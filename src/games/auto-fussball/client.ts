// Autofußball client: team-oriented pitch, interpolated cars (with heading) and ball, light prediction of the own car.
import type { ControlLayout } from '../../core/game-api';
import { floor, preload, put, flag } from '../../ui/floors';
import { dq, dqAngle, POS_Q, VEL_Q } from '../_arena/codec';
import { cooldownRing, shadow, teamBadge } from '../_arena/draw';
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
  private roll = 0;
  private trail = 0;

  protected layout(): ControlLayout { return meta.controls; }
  protected makeBuffer(): InterpBuffer {
    const n = this.ctx.players.length;
    this.setupTeams(assignTeams(this.ctx.players, !!this.ctx.settings?.teamMode), 'football');
    this.boosting = new Array(n).fill(0);
    preload('pe_auto_blau', 'pe_auto_rot', 'ball', 'tor_blau', 'tor_rot', 'flamme_s');
    const b = new InterpBuffer(n + 1, STRIDE);
    b.angle = [4];
    return b;
  }
  protected makePredictor(): Predictor | null {
    if (this.myIdx < 0) return null;
    this.myH = this.myTeam === 0 ? 0 : Math.PI;
    return new Predictor(buildWorld(this.ctx.players.length, this.ctx.difficulty).w.segs, R_CAR, 4, CAR_DAMP, 0.4, G_PLAYER, G_PLAYER | G_BALL);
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
    g.lineWidth = 1.3; g.strokeStyle = '#D9B27C'; g.lineJoin = 'round'; g.stroke(); g.lineWidth = 0.75; g.strokeStyle = '#FFF9EE'; g.stroke(); // card edge with a light fold
    g.lineWidth = 0.32; g.strokeStyle = 'rgba(255,249,238,.85)';
    g.beginPath(); g.moveTo(0, -Hh); g.lineTo(0, Hh); g.stroke(); g.beginPath(); g.arc(0, 0, Hh * 0.3, 0, 6.2832); g.stroke();
    for (const sx of [-1, 1]) g.strokeRect(sx > 0 ? L - gw * 0.8 : -L, -gw * 1.3, gw * 0.8, gw * 2.6);
    this.drawGoals();
    this.endWorld();
    this.drawGoalSigns();
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = sx * (L - c * 0.42), y = sy * (Hh - c * 0.42); flag(g, sx < 0 ? 'blau' : 'rot', this.px(x, y), this.py(x, y) + s * 0.3, s * 2.3, this.reduced ? 0 : this.time + sx + sy * 0.3); }

    // ball (under the cars' heads, above the floor)
    const bo = n * STRIDE, bx = this.px(f[bo], f[bo + 1]), by = this.py(f[bo], f[bo + 1]), br = R_BALL * s;
    this.roll += (this.svx(f[bo + 2], f[bo + 3]) / br) * dt * 0.8;
    shadow(g, bx + br * 0.1, by + br * 0.28, br, br * 0.95);
    put(g, 'ball', bx, by, br * 2.04, br * 2.04, this.roll);
    // cars (me on top)
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n; i++) {
        if ((i === this.myIdx ? 1 : 0) !== pass) continue;
        const o = i * STRIDE, me = i === this.myIdx;
        const x = this.px(f[o], f[o + 1]), y = this.py(f[o], f[o + 1]);
        this.drawCar(x, y, R_CAR * s, this.sang(me ? this.myH : f[o + 4]), this.team[i], this.ctx.players[i], me, this.boosting[i] > 0 || (me && this.boostLocal > 0), dt);
      }
    }
    this.drawBanner(dt);
  }

  /** The car fills its collision circle (half length 1.2 r, half width .95 r); the player's head looks out of the roof. */
  private drawCar(x: number, y: number, r: number, ang: number, team: number, who: FigureLike, me: boolean, boost: boolean, dt: number): void {
    const g = this.g;
    if (me) cooldownRing(g, x, y, r * 1.45, this.cdLocal <= 0 ? 1 : 1 - this.cdLocal / BOOST_CD);
    shadow(g, x + r * 0.08, y + r * 0.22, r * 1.12, r);
    g.save(); g.translate(x, y); g.rotate(ang);
    if (boost) {
      put(g, 'flamme_s', -r * (1.75 + 0.12 * Math.sin(this.time * 16)), 0, r * 0.9, r * (1.2 + 0.25 * Math.sin(this.time * 12)), Math.PI / 2);
      this.trail += dt; if (this.trail > 0.05 && !this.reduced) { this.trail = 0; this.scraps.burst(x - Math.cos(ang) * r * 1.6, y - Math.sin(ang) * r * 1.6, 1, ['#FFF9EE', '#FBE2BE'], 40, 0); }
      g.scale(1.07, 0.95);
    }
    put(g, team === 0 ? 'pe_auto_blau' : 'pe_auto_rot', 0, 0, r * 2.5, r * 2.03);
    g.restore();
    drawFace(g, who, x, y - r * 0.12, r * 1.15);
    teamBadge(g, x + r * 0.85, y - r * 0.95, Math.max(4, r * 0.26), team, TEAM_COLORS[team]);
  }
}
