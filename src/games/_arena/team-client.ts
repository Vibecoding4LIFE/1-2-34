// Client base for the two team games: team-oriented view (own goal at the bottom on portrait / left on landscape),
// score header, goal celebration. Subclasses draw the pitch and the entities.
import { ArenaClient } from './client-base';
import { put, flag } from '../../ui/floors';
import { DISPLAY, PARTY, Scraps, outlinedText, teamBadge } from './draw';
import { PAUSE, rinkFor, TEAM_COLORS, TEAM_NAMES, type RinkSpec } from './team-match';

export abstract class TeamArenaClient extends ArenaClient {
  protected rink!: RinkSpec;
  protected team: number[] = [];
  protected score = [0, 0];
  protected phase = 0;
  protected goalSeq = -1;
  protected lastScorer = -1;
  protected lastTeam = -1;
  protected left = 0;
  protected banner = 0;       // seconds the goal banner is still shown
  protected myTeam = 0;
  protected scraps = new Scraps();
  private party = false;
  protected kind: 'hockey' | 'football' = 'hockey';

  protected setupTeams(team: number[], kind: 'hockey' | 'football'): void {
    this.team = team; this.kind = kind;
    this.rink = rinkFor(this.ctx.players.length, kind, this.ctx.difficulty);
    this.myTeam = this.myIdx >= 0 ? team[this.myIdx] : 0;
  }

  /** Parse the common header fields (call from parse()). */
  protected parseHead(m: { t?: number; h?: number[] }): void {
    const h = m.h;
    this.left = m.t ?? 0;
    if (!h || h.length < 6) return;
    this.score[0] = h[0]; this.score[1] = h[1];
    this.phase = h[2];
    this.lastScorer = h[4] - 1; this.lastTeam = h[5] - 1;
    if (this.goalSeq >= 0 && h[3] !== this.goalSeq) this.onGoal();
    this.goalSeq = h[3];
  }

  protected onGoal(): void {
    this.banner = 2.2; this.party = true;
    const mine = this.lastTeam === this.myTeam && this.myIdx >= 0;
    this.ctx.audio.sfx(this.myIdx < 0 ? 'score' : mine ? 'win' : 'lose', { volume: 0.8 });
    this.ctx.haptics(mine ? [30, 40, 30, 40, 80] : 50);
  }

  protected rotFor(): number {
    const portrait = this.ch() > this.cw() * 1.05;
    return portrait ? (this.myTeam === 0 ? 3 : 1) : (this.myTeam === 0 ? 0 : 2);
  }

  protected fitRink(pad = 6): void {
    const r = this.rink;
    this.fitView(0, 0, r.L + r.pocket + 0.8, r.H + 0.8, this.rotFor(), pad);
  }

  protected hudText(): string {
    return `▲ ${this.score[0]} : ${this.score[1]} ■`;
  }

  protected inPause(): boolean { return this.phase === PAUSE; }

  /** Paper goals behind both goal lines (world space); the posts reach a little beyond the mouth. */
  protected drawGoals(): void {
    const r = this.rink, w = r.pocket + 0.9, h = r.goalW + 1.8;
    put(this.g, 'tor_blau', -r.L - w / 2 + 0.7, 0, w, h);
    put(this.g, 'tor_rot', r.L + w / 2 - 0.7, 0, w, h, Math.PI);
  }
  /** Team signs beside the goals: triangle and square, so the side never depends on colour alone. */
  protected drawGoalSigns(): void {
    const r = this.rink;
    for (let t = 0; t < 2; t++) { const x = (t === 0 ? -1 : 1) * (r.L + r.pocket * 0.5), y = r.goalW / 2 + 2.6; teamBadge(this.g, this.px(x, -y), this.py(x, -y), Math.max(6, this.vs * 0.95), t, TEAM_COLORS[t]); }
    // a flag in the team colour behind each goal; it flutters harder right after a goal
    for (let t = 0; t < 2; t++) { const x = (t === 0 ? -1 : 1) * (r.L + r.pocket * 0.5), y = r.goalW / 2 + 1.4; flag(this.g, t === 0 ? 'blau' : 'rot', this.px(x, y) - this.vs, this.py(x, y) + this.vs * 3.4, this.vs * 3.4, this.reduced ? 0 : this.time * (this.banner > 0 && t === this.lastTeam ? 2 : 1)); }
  }

  /** Goal banner, paper scraps and the last seconds. The score itself is in the HUD strip. */
  protected drawBanner(dt: number): void {
    const g = this.g, W = this.cw(), H = this.ch();
    if (this.party) {
      this.party = false;
      const x = (this.lastTeam === 0 ? 1 : -1) * this.rink.L;
      this.scraps.fx('konfetti', this.cw() / 2, this.ch(), Math.min(this.cw() * 0.7, this.ch() * 1.3)); this.scraps.bang(this.px(x, 0), this.py(x, 0), Math.min(this.cw(), this.ch()) * 0.55);
      if (!this.reduced) this.scraps.burst(this.px(x, 0), this.py(x, 0), 60, PARTY, 300, 120);
    }
    this.scraps.draw(g, dt);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (this.left <= 5 && this.left > 0 && !this.inPause()) { g.globalAlpha = 0.4; outlinedText(g, String(this.left), W / 2, H * 0.5, 72, '#2B211C', '#FFF9EE'); g.globalAlpha = 1; }
    if (this.banner <= 0) return;
    this.banner -= dt;
    const u = Math.min(1, (2.2 - this.banner) * 4), k = this.reduced ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2; // pops a little past its size, then settles
    const name = this.lastScorer >= 0 ? this.ctx.players[this.lastScorer]?.name ?? '' : TEAM_NAMES[Math.max(0, this.lastTeam)];
    g.save(); g.globalAlpha = Math.min(1, this.banner * 4); g.translate(W / 2, H * 0.4); g.scale(k, k);
    g.fillStyle = 'rgba(80,50,30,.2)'; this.plate(W, 5); g.fillStyle = '#FFF9EE'; this.plate(W, 0);
    outlinedText(g, 'TOR!', 0, -12, 62, this.lastTeam === 0 ? '#7DBDF0' : '#F58E84', '#FFF9EE', W - 60);
    g.font = `400 20px ${DISPLAY}`; g.fillStyle = '#2B211C'; g.fillText(`${this.lastTeam === 0 ? '▲' : '■'} ${name}`, 0, 36, 240);
    g.restore();
  }
  private plate(W: number, dy: number): void {
    const g = this.g, w = Math.min(290, W - 30) / 2, h = 62, c = 16;
    g.beginPath(); g.moveTo(-w + c, dy - h); g.lineTo(w - c, dy - h); g.lineTo(w, dy - h + c); g.lineTo(w, dy + h - c); g.lineTo(w - c, dy + h); g.lineTo(-w + c, dy + h); g.lineTo(-w, dy + h - c); g.lineTo(-w, dy - h + c); g.closePath(); g.fill();
  }
}
