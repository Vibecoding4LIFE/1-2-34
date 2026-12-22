import { describe, expect, it } from 'vitest';
import { computeStats, type MatchRec } from '../../src/core/stats';
import { gameInfo, pickableGames } from '../../src/ui/catalog';

describe('game names', () => {
  it('have no hyphens (except the name of the app) and are never a technical id', () => {
    for (const g of pickableGames().metas) {
      expect(g.name.replace('1-2-34', '')).not.toMatch(/-/);
      expect(gameInfo(g.id).name).not.toBe(g.id);
    }
  });
  it('removed or unknown games in old matches get a readable name', () => {
    expect(gameInfo('lauf-dschungel').name).toBe('Dschungellauf');
    expect(gameInfo('gibt-es-nicht').name).toBe('Altes Spiel');
  });
  it('a removed game is not the favourite game any more', () => {
    const r = (g: string) => ({ g, place: 1, score: 1, pts: 1, n: 2 });
    const m = { id: 'x', at: 1, place: 1, total: 5, sec: 60, n: 2, rounds: [r('lauf-dschungel'), r('lauf-dschungel'), r('zahlen-jagd')] } as unknown as MatchRec;
    const s = computeStats([m], pickableGames().metas.map((g) => g.id));
    expect([s.favGame, s.bestGame, s.distinctGames, s.wins]).toEqual(['zahlen-jagd', 'zahlen-jagd', 1, 1]);
  });
});
