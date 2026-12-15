// Fake local history for screenshots (mock mode with ?demo=1 only; never written to storage).
import type { MatchRec, SeriesRec } from '../core/stats';

const GAMES = ['zahlen-jagd', 'ampel-reflex', 'tipp-tempo', 'quiz-rakete', 'wortblitz', 'memory-blitz', 'kart-sprint', 'muenzen-fang'];
const WHO: [string, string, string][] = [['Du', '😎', '#f5f749'], ['Lisa', '🦊', '#ff3d7f'], ['Tom', '🐙', '#2ec5ff'], ['Mia', '🦄', '#20d48a'], ['Jonas', '🤖', '#ffb000']];

export function demoMatches(): MatchRec[] {
  const out: MatchRec[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 14; i++) {
    const n = 5, rounds = 5 + (i % 3);
    const series: SeriesRec[] = WHO.map(([name, emoji, color], k) => ({ name, emoji, color, me: k === 0, pts: [] }));
    const recs = [];
    for (let r = 0; r < rounds; r++) {
      const order = WHO.map((_, k) => k).sort(() => rnd() - 0.5);
      if (rnd() < 0.35) order.sort((a) => (a === 0 ? -1 : 0));
      const place = order.indexOf(0) + 1;
      order.forEach((k, pi) => series[k].pts.push((series[k].pts[r - 1] ?? 0) + [10, 7, 5, 4, 3][pi]));
      const g = GAMES[(i + r * 3) % GAMES.length];
      recs.push({ g, place, score: g === 'ampel-reflex' ? 1400 + Math.round(rnd() * 600) : Math.round(2000 - place * 250 + rnd() * 100), pts: [10, 7, 5, 4, 3][place - 1], n, win: WHO[order[0]][0], rr: g === 'ampel-reflex' ? 5 : undefined });
    }
    const totals = series.map((s) => s.pts[s.pts.length - 1]);
    const place = 1 + totals.filter((v) => v > totals[0]).length;
    out.push({ id: `demo${i}`, at: Date.now() - (14 - i) * 86400e3 * 0.8, sec: 380 + i * 20, players: n, humans: 4, place, total: totals[0], team: i % 5 === 4, comeback: false, neverLast: i % 3 === 0, rounds: recs, series });
  }
  return out;
}
