// Which cosmetics are unlocked right now (daily challenge + achievements) - ties core/cosmetics to the stored progress.
import { COSMETICS, isUnlocked, type Cosmetic, type UnlockState } from './cosmetics';
import { loadDaily } from './daily';
import { loadMatches, loadUnlocked } from './stats';

export function currentUnlockState(): UnlockState {
  const d = loadDaily();
  return { matches: loadMatches().length, daily: d.done, bestStreak: d.best, achievements: Object.keys(loadUnlocked()) };
}
export const unlockedCosmetics = (): Cosmetic[] => { const u = currentUnlockState(); return COSMETICS.filter((c) => isUnlocked(c, u)); };
