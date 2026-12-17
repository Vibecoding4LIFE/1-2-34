// Auto-Fußball client: team-oriented pitch, interpolated cars (with heading) and ball, light prediction of the own car.
import type { ControlLayout } from '../../core/game-api';
import { floor } from '../../ui/floors';
import { dq, dqAngle, POS_Q, VEL_Q } from '../_arena/codec';
import { cooldownRing, FONT, outlinedText, rim, teamBadge } from '../_arena/draw';
import { InterpBuffer } from '../_arena/interp';
import { Predictor, World } from '../_arena/physics';
import { assignTeams, G_BALL, G_PLAYER, TEAM_COLORS } from '../_arena/team-match';
import { TeamArenaClient } from '../_arena/team-client';
import { meta } from './meta';
import { BOOST_CD, CAR_DAMP, R_BALL, R_CAR, STRIDE, buildWorld, driveCar, steer } from './logic';
import { drawFace } from '../../core/figure-canvas';
import type { FigureLike } from '../../core/figure';

export class FussballClient extends TeamArenaClient {
  private cdLocal = 0;
  private boostLocal = 0;
  private myH = 0;
  private hSnap = 0;
  private boosting: number[] = [];

  protected layout(): ControlLayout { return meta.controls; }
  protected makeBuffer(): InterpBuffer {
    const n = this.ctx.players.length;
    this.setupTeams(assignTeams(this.ctx.players, !!this.ctx.settings?.teamMode), 'football');
    this.boosting = new Array(n).fill(0);
    const b = new InterpBuffer(n + 1, STRIDE);
    b.angle = [4];
    return b;
  }
  protected makePredictor(): Predictor | null {
    if (this.myIdx < 0) return null;
    this.myH = this.myTeam === 0 ? 0 : Math.PI;
    return new Predictor(buildWorld(this.ctx.players.length).w.segs, R_CAR, 4, CAR_DAMP, 0.4, G_PLAYER, G_PLAYER | G_BALL);
  }
  protected drive(w: World, dt: number): void {
    if (this.inPause()) return;
    // heading follows the host's value gently and steers locally in between
    this.myH = steer(this.myH, this.stickX, this.stickY, dt);
    driveCar(w, 0, this.myH, this.stickX, this.stickY, this.boostLocal > 0, dt);
  }
  protected predActive(): boolean { return !this.inPause(); }

  protected parse(s: unknown, into: Float64Array): number {
    const m = s as { k?: number; t?: number; h?: number[]; e?: number[] };
    const n = this.buf.count;
    if (!Array.isArray(m.e) || typeof m.k !== 'number' || m.e.length < n * STRIDE) return -1;
    const e = m.e;
    for (let i = 0, o = 0; i < n; i++, o += STRIDE) {
      into[o] = dq(e[o], POS_Q); into[o + 1] = dq(e[o + 1], POS_Q); into[o + 2] = dq(e[o + 2], VEL_Q); into[o + 3] = dq(e[o + 3], VEL_Q);
      into[o + 4] = dqAngle(e[o + 4]); into[o + 5] = e[o + 5]; into[o + 6] = e[o + 6] / 10;
      if (i < n - 1) {
        if (e[o + 5] && !this.boosting[i]) this.ctx.audio.sfx('whoosh', { volume: i === this.myIdx ? 0.5 : 0.15, pitch: 0.8 });
        this.boosting[i] = e[o + 5];
      }
    }
    this.parseHead(m);
    if (this.myIdx >= 0) {
      const o = this.myIdx * STRIDE;
      this.hSnap = into[o + 4];
      let d = this.hSnap - this.myH; d -= Math.round(d / 6.2832) * 6.2832;
      if (Math.abs(d) > 0.8) this.myH = this.hSnap; else this.myH += d * 0.1;
      const cd = e[o + 6] / 10; if (cd > 0) this.cdLocal = cd; else if (this.cdLocal < 0.2) this.cdLocal = 0;
    }
    return m.k;
  }

  protected onAction(): void {
    if (this.cdLocal > 0) return;
    this.cdLocal = BOOST_CD; this.boostLocal = 0.9; this.ctx.audio.sfx('whoosh', { volume: 0.5, pitch: 0.8 }); this.ctx.haptics(15);
  }

  protected draw(dt: number, f: Float64Array): void {
    const g = this.g, W = this.cw(), H = this.ch(), n = this.buf.count - 1;
    this.cdLocal = Math.max(0, this.cdLocal - dt); this.boostLocal = Math.max(0, this.boostLocal - dt);
    this.fitRink(); const s = this.vs;
    const r = this.rink;
    g.fillStyle = '#0a2a14'; g.fillRect(0, 0, W, H);
    this.beginWorld();
    const L = r.L, Hh = r.H, c = r.chamfer, P = r.pocket, gw = r.goalW / 2;
    g.beginPath();
    g.moveTo(-L + c, -Hh); g.lineTo(L - c, -Hh); g.lineTo(L, -Hh + c); g.lineTo(L, -gw); g.lineTo(L + P, -gw); g.lineTo(L + P, gw); g.lineTo(L, gw); g.lineTo(L, Hh - c);
    g.lineTo(L - c, Hh); g.lineTo(-L + c, Hh); g.lineTo(-L, Hh - c); g.lineTo(-L, gw); g.lineTo(-L - P, gw); g.lineTo(-L - P, -gw); g.lineTo(-L, -gw); g.lineTo(-L, -Hh + c); g.closePath();
    g.fillStyle = '#2f9d46'; g.fill(); g.save(); g.clip();
    const fl = floor('rasen');
    if (fl) g.drawImage(fl, -L - P, -Hh, 2 * (L + P), 2 * Hh);
    else { g.fillStyle = '#35ab4e'; for (let x = -L, i = 0; x < L; x += L / 5, i++) if (i & 1) g.fillRect(x, -Hh, L / 5, Hh * 2); }
    g.restore();
    g.lineWidth = 0.9; g.strokeStyle = '#e8ffe8'; g.lineJoin = 'round'; g.stroke();
    g.lineWidth = 0.35; g.strokeStyle = 'rgba(255,255,255,.7)';
    g.beginPath(); g.moveTo(0, -Hh); g.lineTo(0, Hh); g.stroke(); g.beginPath(); g.arc(0, 0, Hh * 0.3, 0, 6.2832); g.stroke();
    for (let t = 0; t < 2; t++) {
      const sx = t === 0 ? -1 : 1;
      g.fillStyle = TEAM_COLORS[t]; g.globalAlpha = 0.85; g.fillRect(Math.min(sx * L, sx * (L + P)), -gw, P, gw * 2); g.globalAlpha = 1;
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 0.35; g.strokeRect(sx > 0 ? L - gw * 0.9 : -L, -gw * 1.3, gw * 0.9, gw * 2.6);
    }
    this.endWorld();
    for (let t = 0; t < 2; t++) { const sx = t === 0 ? -1 : 1; teamBadge(g, this.px(sx * (L + P * 0.5), 0), this.py(sx * (L + P * 0.5), 0), Math.max(5, s * 1.2), t, '#fff'); }

    // cars (me on top)
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n; i++) {
        if ((i === this.myIdx ? 1 : 0) !== pass) continue;
        const o = i * STRIDE, p = this.ctx.players[i], t = this.team[i];
        const x = this.px(f[o], f[o + 1]), y = this.py(f[o], f[o + 1]);
        const ang = this.sang(i === this.myIdx ? this.myH : f[o + 4]);
        this.drawCar(x, y, R_CAR * s, ang, t, p, i === this.myIdx, this.boosting[i] > 0 || (i === this.myIdx && this.boostLocal > 0));
        if (i === this.myIdx) cooldownRing(g, x, y, R_CAR * s * 1.8, this.cdLocal <= 0 ? 1 : 1 - this.cdLocal / BOOST_CD);
      }
    }
    // ball
    const bo = n * STRIDE, bx = this.px(f[bo], f[bo + 1]), by = this.py(f[bo], f[bo + 1]), br = R_BALL * s;
    g.fillStyle = '#fff'; g.strokeStyle = '#1c1c28'; g.lineWidth = Math.max(2, br * 0.12);
    g.beginPath(); g.arc(bx, by, br, 0, 6.2832); g.fill(); g.stroke();
    g.fillStyle = '#1c1c28';
    const rot = (f[bo] + f[bo + 1]) * 0.2;
    g.beginPath(); for (let k = 0; k < 5; k++) { const a = rot + k * 1.2566; g.lineTo(bx + Math.cos(a) * br * 0.38, by + Math.sin(a) * br * 0.38); } g.closePath(); g.fill();
    for (let k = 0; k < 5; k++) { const a = rot + 0.6283 + k * 1.2566; g.beginPath(); g.arc(bx + Math.cos(a) * br * 0.8, by + Math.sin(a) * br * 0.8, br * 0.14, 0, 6.2832); g.fill(); }

    this.drawScoreboard(dt);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (this.left <= 5 && this.left > 0 && !this.inPause()) outlinedText(g, String(this.left), W / 2, H * 0.5, 64, 'rgba(255,255,255,.35)');
    g.font = `16px ${FONT}`;
  }

  private drawCar(x: number, y: number, r: number, ang: number, team: number, who: FigureLike, me: boolean, boost: boolean): void {
    const g = this.g;
    g.save(); g.translate(x, y); g.rotate(ang);
    if (boost) { g.fillStyle = 'rgba(255,170,40,.85)'; g.beginPath(); g.moveTo(-r * 1.1, -r * 0.5); g.lineTo(-r * (2.2 + 0.4 * Math.sin(this.time * 40)), 0); g.lineTo(-r * 1.1, r * 0.5); g.closePath(); g.fill(); }
    if (me) { g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, r * 0.16); g.globalAlpha = 0.55 + 0.35 * Math.sin(this.time * 8); g.beginPath(); g.arc(0, 0, r * 1.5, 0, 6.2832); g.stroke(); g.globalAlpha = 1; }
    g.fillStyle = TEAM_COLORS[team]; g.strokeStyle = '#0b0320'; g.lineWidth = Math.max(2, r * 0.15);
    g.beginPath(); g.roundRect(-r * 1.1, -r * 0.8, r * 2.2, r * 1.6, r * 0.45); g.fill(); g.stroke();
    // stripes (team 0) / dots (team 1) so the team never relies on colour alone
    g.fillStyle = 'rgba(255,255,255,.85)';
    if (team === 0) { g.fillRect(-r * 0.15, -r * 0.8, r * 0.3, r * 1.6); } else { for (let k = -1; k <= 1; k += 2) { g.beginPath(); g.arc(k * r * 0.45, 0, r * 0.17, 0, 6.2832); g.fill(); } }
    g.fillStyle = 'rgba(20,30,60,.8)'; g.fillRect(r * 0.55, -r * 0.6, r * 0.28, r * 1.2);   // windscreen = front
    g.restore();
    if (r >= 8) drawFace(g, who, x, y, r * 1.05);
    rim(g, x, y, 0, 0);
  }
}
