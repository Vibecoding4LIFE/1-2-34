// Eis-Hockey client: team-oriented rink (own goal at the bottom on portrait), interpolated players and puck.
import type { ControlLayout } from '../../core/game-api';
import { floor, preload, put } from '../../ui/floors';
import { drawFigure } from '../../core/figure-canvas';
import { dq, POS_Q, VEL_Q } from '../_arena/codec';
import { cooldownRing, shadow, teamBadge } from '../_arena/draw';
import { InterpBuffer } from '../_arena/interp';
import { Predictor, World } from '../_arena/physics';
import { assignTeams, G_BALL, G_PLAYER, TEAM_COLORS } from '../_arena/team-match';
import { TeamArenaClient } from '../_arena/team-client';
import { meta } from './meta';
import { DAMP, R_PLAYER, R_PUCK, SHOT_CD, STRIDE, buildWorld, drive } from './logic';

export class HockeyClient extends TeamArenaClient {
  private cdLocal = 0;
  private flags: number[] = [];
  private aim: number[] = [];
  private swing: number[] = [];

  protected layout(): ControlLayout { return meta.controls; }
  protected makeBuffer(): InterpBuffer {
    const n = this.ctx.players.length;
    this.setupTeams(assignTeams(this.ctx.players, !!this.ctx.settings?.teamMode), 'hockey');
    this.flags = new Array(n).fill(0); this.swing = new Array(n).fill(0); this.aim = this.team.map((t) => (t === 0 ? 0 : Math.PI));
    preload('puck', 'schlaeger', 'tor_blau', 'tor_rot');
    return new InterpBuffer(n + 1, STRIDE);
  }
  protected makePredictor(): Predictor | null {
    if (this.myIdx < 0) return null;
    return new Predictor(buildWorld(this.ctx.players.length).w.segs, R_PLAYER, 3, DAMP, 0.6, G_PLAYER, G_PLAYER | G_BALL);
  }
  protected drive(w: World, dt: number): void { if (!this.inPause()) drive(w, 0, this.stickX, this.stickY, dt); }
  protected predActive(): boolean { return !this.inPause(); }

  protected parse(s: unknown, into: Float64Array): number {
    const m = s as { k?: number; t?: number; h?: number[]; e?: number[] };
    const n = this.buf.count;
    if (!Array.isArray(m.e) || typeof m.k !== 'number' || m.e.length < n * STRIDE) return -1;
    const e = m.e;
    for (let i = 0, o = 0; i < n; i++, o += STRIDE) {
      into[o] = dq(e[o], POS_Q); into[o + 1] = dq(e[o + 1], POS_Q); into[o + 2] = dq(e[o + 2], VEL_Q); into[o + 3] = dq(e[o + 3], VEL_Q);
      into[o + 4] = e[o + 4]; into[o + 5] = e[o + 5] / 10;
      if (i < n - 1) {
        if (e[o + 4] && !this.flags[i]) { this.swing[i] = 0.25; this.ctx.audio.sfx('hit', { volume: i === this.myIdx ? 0.6 : 0.25, pitch: 1.3 }); }
        this.flags[i] = e[o + 4];
      }
    }
    this.parseHead(m);
    if (this.myIdx >= 0) { const cd = e[this.myIdx * STRIDE + 5] / 10; if (cd > 0) this.cdLocal = cd; else if (this.cdLocal < 0.2) this.cdLocal = 0; }
    return m.k;
  }

  protected onAction(): void {
    if (this.cdLocal > 0) return;
    this.cdLocal = SHOT_CD; this.ctx.haptics(10);
  }

  protected draw(dt: number, f: Float64Array): void {
    const g = this.g, W = this.cw(), H = this.ch(), n = this.buf.count - 1, s0 = this.vs;
    this.cdLocal = Math.max(0, this.cdLocal - dt);
    this.fitRink(); const s = this.vs; void s0;
    const r = this.rink;
    g.fillStyle = '#10253f'; g.fillRect(0, 0, W, H);
    this.beginWorld();
    const L = r.L, Hh = r.H, c = r.chamfer, P = r.pocket, gw = r.goalW / 2;
    // ice + boards outline
    g.beginPath();
    g.moveTo(-L + c, -Hh); g.lineTo(L - c, -Hh); g.lineTo(L, -Hh + c); g.lineTo(L, -gw); g.lineTo(L + P, -gw); g.lineTo(L + P, gw); g.lineTo(L, gw); g.lineTo(L, Hh - c);
    g.lineTo(L - c, Hh); g.lineTo(-L + c, Hh); g.lineTo(-L, Hh - c); g.lineTo(-L, gw); g.lineTo(-L - P, gw); g.lineTo(-L - P, -gw); g.lineTo(-L, -gw); g.lineTo(-L, -Hh + c); g.closePath();
    const ice = g.createLinearGradient(0, -Hh, 0, Hh); ice.addColorStop(0, '#f3fbff'); ice.addColorStop(1, '#cfeaf7');
    g.fillStyle = ice; g.fill(); { const fl = floor('eis'); if (fl) { g.save(); g.clip(); g.drawImage(fl, -L - P, -Hh, 2 * (L + P), 2 * Hh); g.restore(); } } g.lineWidth = 1.3; g.strokeStyle = '#D9B27C'; g.lineJoin = 'round'; g.stroke(); g.lineWidth = 0.75; g.strokeStyle = '#FFF9EE'; g.stroke();
    // markings
    g.lineWidth = 0.35;
    g.strokeStyle = '#F58E84'; g.beginPath(); g.moveTo(0, -Hh); g.lineTo(0, Hh); g.stroke();
    g.strokeStyle = '#7DBDF0'; g.beginPath(); g.moveTo(-L * 0.45, -Hh); g.lineTo(-L * 0.45, Hh); g.moveTo(L * 0.45, -Hh); g.lineTo(L * 0.45, Hh); g.stroke();
    g.beginPath(); g.arc(0, 0, Hh * 0.28, 0, 6.2832); g.stroke();
    for (let t = 0; t < 2; t++) { const sx = t === 0 ? -1 : 1; g.strokeStyle = TEAM_COLORS[t]; g.lineWidth = 0.5; g.beginPath(); g.arc(sx * L, 0, gw * 1.15, sx > 0 ? Math.PI / 2 : -Math.PI / 2, sx > 0 ? Math.PI * 1.5 : Math.PI / 2); g.stroke(); }
    this.drawGoals();
    this.endWorld();
    this.drawGoalSigns();

    // puck trail + puck
    const po = n * STRIDE, px = this.px(f[po], f[po + 1]), py = this.py(f[po], f[po + 1]), pr = R_PUCK * s;
    if (Math.hypot(f[po + 2], f[po + 3]) > 10) { g.strokeStyle = 'rgba(117,89,95,.28)'; g.lineWidth = pr * 1.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(px, py); g.lineTo(px - this.svx(f[po + 2], f[po + 3]) * 0.06, py - this.svy(f[po + 2], f[po + 3]) * 0.06); g.stroke(); }
    // players (me last): team disc on the ice, head on top, stick towards the way they skate
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n; i++) {
        const me = i === this.myIdx; if ((me ? 1 : 0) !== pass) continue;
        const o = i * STRIDE, t = this.team[i], x = this.px(f[o], f[o + 1]), y = this.py(f[o], f[o + 1]), rad = R_PLAYER * s;
        const vx = this.svx(f[o + 2], f[o + 3]), vy = this.svy(f[o + 2], f[o + 3]);
        if (Math.hypot(vx, vy) > 12) { let d = Math.atan2(vy, vx) - this.aim[i]; d -= Math.round(d / 6.2832) * 6.2832; this.aim[i] += d * Math.min(1, dt * 12); }
        this.swing[i] = Math.max(0, this.swing[i] - dt);
        if (me) cooldownRing(g, x, y, rad * 1.45, this.cdLocal <= 0 ? 1 : 1 - this.cdLocal / SHOT_CD);
        shadow(g, x, y + rad * 0.2, rad * 1.1, rad);
        g.fillStyle = TEAM_COLORS[t]; g.strokeStyle = '#FFF9EE'; g.lineWidth = Math.max(2, rad * 0.14); g.beginPath(); g.arc(x, y, rad, 0, 6.2832); g.fill(); g.stroke();
        const a = this.aim[i] + (this.swing[i] > 0 && !this.reduced ? Math.sin((0.25 - this.swing[i]) * 25) * 1.1 : 0.35);
        put(g, 'schlaeger', x + Math.cos(a) * rad * 1.05, y + Math.sin(a) * rad * 1.05, rad * 1.3, 0, a - Math.PI / 4);
        drawFigure(g, this.ctx.players[i], x, y - rad * 0.15, rad * 0.78);
        teamBadge(g, x + rad * 0.9, y - rad * 0.95, Math.max(4, rad * 0.28), t, TEAM_COLORS[t]);
      }
    }
    shadow(g, px, py + pr * 0.3, pr * 1.1, pr);
    put(g, 'puck', px, py, Math.max(10, pr * 2.2));
    this.drawBanner(dt);
  }
}
