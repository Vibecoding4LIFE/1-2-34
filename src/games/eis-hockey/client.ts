// Eis-Hockey client: team-oriented rink (own goal at the bottom on portrait), interpolated players and puck.
import type { ControlLayout } from '../../core/game-api';
import { floor } from '../../ui/floors';
import { dq, POS_Q, VEL_Q } from '../_arena/codec';
import { avatar, cooldownRing, FONT, outlinedText, teamBadge } from '../_arena/draw';
import { InterpBuffer } from '../_arena/interp';
import { Predictor, World } from '../_arena/physics';
import { assignTeams, G_BALL, G_PLAYER, TEAM_COLORS } from '../_arena/team-match';
import { TeamArenaClient } from '../_arena/team-client';
import { meta } from './meta';
import { DAMP, R_PLAYER, R_PUCK, SHOT_CD, STRIDE, buildWorld, drive } from './logic';

export class HockeyClient extends TeamArenaClient {
  private cdLocal = 0;
  private flags: number[] = [];

  protected layout(): ControlLayout { return meta.controls; }
  protected makeBuffer(): InterpBuffer {
    const n = this.ctx.players.length;
    this.setupTeams(assignTeams(this.ctx.players, !!this.ctx.settings?.teamMode), 'hockey');
    this.flags = new Array(n).fill(0);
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
        if (e[o + 4] && !this.flags[i]) { this.ctx.audio.sfx('hit', { volume: i === this.myIdx ? 0.6 : 0.25, pitch: 1.3 }); }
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
    g.fillStyle = ice; g.fill(); { const fl = floor('eis'); if (fl) { g.save(); g.clip(); g.drawImage(fl, -L - P, -Hh, 2 * (L + P), 2 * Hh); g.restore(); } } g.lineWidth = 0.9; g.strokeStyle = '#2b4f7a'; g.lineJoin = 'round'; g.stroke();
    // markings
    g.lineWidth = 0.35;
    g.strokeStyle = 'rgba(220,60,60,.7)'; g.beginPath(); g.moveTo(0, -Hh); g.lineTo(0, Hh); g.stroke();
    g.strokeStyle = 'rgba(50,110,220,.6)'; g.beginPath(); g.moveTo(-L * 0.45, -Hh); g.lineTo(-L * 0.45, Hh); g.moveTo(L * 0.45, -Hh); g.lineTo(L * 0.45, Hh); g.stroke();
    g.beginPath(); g.arc(0, 0, Hh * 0.28, 0, 6.2832); g.stroke();
    // goal pockets in team colour (own goal marked with the team symbol)
    for (let t = 0; t < 2; t++) {
      const sx = t === 0 ? -1 : 1;
      g.fillStyle = TEAM_COLORS[t]; g.globalAlpha = 0.85; g.fillRect(Math.min(sx * L, sx * (L + P)), -gw, P, gw * 2); g.globalAlpha = 1;
      g.strokeStyle = TEAM_COLORS[t]; g.lineWidth = 0.5; g.beginPath(); g.arc(sx * L, 0, gw * 1.15, sx > 0 ? Math.PI / 2 : -Math.PI / 2, sx > 0 ? Math.PI * 1.5 : Math.PI / 2); g.stroke();
    }
    this.endWorld();
    for (let t = 0; t < 2; t++) {
      const sx = t === 0 ? -1 : 1;
      teamBadge(g, this.px(sx * (L + P * 0.5), 0), this.py(sx * (L + P * 0.5), 0), Math.max(5, s * 1.2), t, '#fff');
    }

    // puck trail + puck
    const po = n * STRIDE, px = this.px(f[po], f[po + 1]), py = this.py(f[po], f[po + 1]);
    const sp = Math.hypot(f[po + 2], f[po + 3]);
    if (sp > 10) { g.strokeStyle = 'rgba(30,40,70,.35)'; g.lineWidth = R_PUCK * s * 1.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(px, py); g.lineTo(px - this.svx(f[po + 2], f[po + 3]) * 0.06, py - this.svy(f[po + 2], f[po + 3]) * 0.06); g.stroke(); }
    // players (me last)
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n; i++) {
        if ((i === this.myIdx ? 1 : 0) !== pass) continue;
        const o = i * STRIDE, p = this.ctx.players[i], t = this.team[i];
        const x = this.px(f[o], f[o + 1]), y = this.py(f[o], f[o + 1]), rad = R_PLAYER * s;
        avatar(g, x, y, rad, TEAM_COLORS[t], t === 0 ? 1 : 2, p, i === this.myIdx, this.time);
        teamBadge(g, x - rad * 0.8, y - rad * 0.95, Math.max(3.5, rad * 0.3), t, TEAM_COLORS[t]);
        if (this.flags[i]) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, rad * 1.5, 0, 6.2832); g.stroke(); }
        if (i === this.myIdx) cooldownRing(g, x, y, rad * 1.7, this.cdLocal <= 0 ? 1 : 1 - this.cdLocal / SHOT_CD);
      }
    }
    g.fillStyle = '#111827'; g.strokeStyle = '#fff'; g.lineWidth = Math.max(1.5, s * 0.25);
    g.beginPath(); g.arc(px, py, Math.max(4, R_PUCK * s), 0, 6.2832); g.fill(); g.stroke();

    this.drawScoreboard(dt);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (this.left <= 5 && this.left > 0 && !this.inPause()) outlinedText(g, String(this.left), W / 2, H * 0.5, 64, 'rgba(255,255,255,.35)');
    g.font = `16px ${FONT}`;
  }
}
