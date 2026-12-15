// Client base for the two team games: team-oriented view (own goal at the bottom on portrait / left on landscape),
// score header, goal celebration. Subclasses draw the pitch and the entities.
import { OVERLAY } from '../../core/ranking';
import { ArenaClient } from './client-base';
import { FONT, outlinedText, teamBadge } from './draw';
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
  protected kind: 'hockey' | 'football' = 'hockey';

  protected setupTeams(team: number[], kind: 'hockey' | 'football'): void {
    this.team = team; this.kind = kind;
    this.rink = rinkFor(this.ctx.players.length, kind);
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
    this.banner = 2.2;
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
    this.fitView(0, 0, r.L + r.pocket + 0.8, r.H + 0.8, this.rotFor(), pad, pad, 38);
  }

  protected hudText(): string {
    return `${this.score[0]} : ${this.score[1]}`;
  }

  protected inPause(): boolean { return this.phase === PAUSE; }

  /** Scoreboard chips (team symbol + colour + number) at the top centre and the goal banner. */
  protected drawScoreboard(dt: number): void {
    const g = this.g, W = this.cw(), H = this.ch();
    const cx = (W - (W > 600 ? 0 : OVERLAY.right * 0.5)) / 2, y = 20;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let t = 0; t < 2; t++) {
      const x = cx + (t === 0 ? -34 : 34);
      teamBadge(g, x + (t === 0 ? -20 : 20), y, 8, t, TEAM_COLORS[t]);
      outlinedText(g, String(this.score[t]), x, y, 26, '#fff', '#0b0320', 40);
    }
    outlinedText(g, ':', cx, y - 2, 24, '#fff');
    if (this.banner > 0) {
      this.banner -= dt;
      const k = Math.min(1, (2.2 - this.banner) * 6);
      const text = this.lastScorer >= 0 ? `${this.ctx.players[this.lastScorer]?.name ?? ''}` : `${TEAM_NAMES[Math.max(0, this.lastTeam)]}`;
      g.save(); g.translate(W / 2, H * 0.42); g.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k);
      outlinedText(g, 'TOR!', 0, 0, Math.min(84, W * 0.2), this.lastTeam >= 0 ? TEAM_COLORS[this.lastTeam] : '#fff', '#0b0320', W - 40);
      g.font = `900 20px ${FONT}`;
      outlinedText(g, `${this.lastTeam === 0 ? '▲' : '■'} ${text}`, 0, Math.min(60, W * 0.14), 22, '#fff', '#0b0320', W - 40);
      g.restore();
    }
  }
}
