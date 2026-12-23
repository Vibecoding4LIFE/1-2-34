// Purely cosmetic avatar extras (hats, frames, effects). Nothing here costs money or changes gameplay.
// Unlocked by the daily challenge (completed days / best streak) and by achievements.
export type CosmeticKind = 'hat' | 'glasses' | 'neck' | 'frame' | 'fx';
export type Unlock = { matches: number } | { daily: number } | { streak: number } | { ach: string };

export interface Cosmetic {
  id: string;
  kind: CosmeticKind;
  name: string;      // German
  nameEn: string;
  glyph: string;     // hats: the emoji drawn on the avatar; frames/fx: preview symbol
  unlock: Unlock;
}

export const COSMETICS: Cosmetic[] = [
  { id: 'hat-top', kind: 'hat', name: 'Zylinder', nameEn: 'Top hat', glyph: '🎩', unlock: { daily: 1 } },
  { id: 'hat-cap', kind: 'hat', name: 'Kappe', nameEn: 'Cap', glyph: '🧢', unlock: { daily: 3 } },
  { id: 'hat-grad', kind: 'hat', name: 'Doktorhut', nameEn: 'Graduate', glyph: '🎓', unlock: { daily: 6 } },
  { id: 'hat-sun', kind: 'hat', name: 'Sonnenhut', nameEn: 'Sun hat', glyph: '👒', unlock: { daily: 10 } },
  { id: 'hat-crown', kind: 'hat', name: 'Krone', nameEn: 'Crown', glyph: '👑', unlock: { streak: 7 } },
  { id: 'hat-helm', kind: 'hat', name: 'Helm', nameEn: 'Helmet', glyph: '⛑️', unlock: { ach: 'ten' } },
  { id: 'hat-party', kind: 'hat', name: 'Partyhut', nameEn: 'Party hat', glyph: '🎉', unlock: { matches: 1 } },
  { id: 'glasses-cool', kind: 'glasses', name: 'Sonnenbrille', nameEn: 'Sunglasses', glyph: '😎', unlock: { matches: 5 } },
  { id: 'neck-scarf', kind: 'neck', name: 'Schal', nameEn: 'Scarf', glyph: '', unlock: { matches: 3 } },
  { id: 'neck-bow', kind: 'neck', name: 'Fliege', nameEn: 'Bow tie', glyph: '', unlock: { daily: 2 } },
  { id: 'neck-cape', kind: 'neck', name: 'Umhang', nameEn: 'Cape', glyph: '', unlock: { ach: 'winstreak' } },
  { id: 'frame-gold', kind: 'frame', name: 'Goldrahmen', nameEn: 'Gold frame', glyph: '🟡', unlock: { streak: 3 } },
  { id: 'frame-neon', kind: 'frame', name: 'Neonrahmen', nameEn: 'Neon frame', glyph: '🟢', unlock: { ach: 'first' } },
  { id: 'frame-rainbow', kind: 'frame', name: 'Regenbogen', nameEn: 'Rainbow', glyph: '🌈', unlock: { streak: 5 } },
  { id: 'fx-sparkle', kind: 'fx', name: 'Glitzer', nameEn: 'Sparkle', glyph: '✨', unlock: { daily: 2 } },
  { id: 'fx-glow', kind: 'fx', name: 'Leuchten', nameEn: 'Glow', glyph: '💡', unlock: { streak: 4 } },
  { id: 'fx-flame', kind: 'fx', name: 'Flammen', nameEn: 'Flames', glyph: '🔥', unlock: { ach: 'winstreak' } },
];

export const cosmeticById = (id: string | undefined): Cosmetic | undefined => (id ? COSMETICS.find((c) => c.id === id) : undefined);

export interface UnlockState { /** finished parties on this phone */ matches?: number; daily: number; bestStreak: number; achievements: ReadonlySet<string> | string[] }

export function isUnlocked(c: Cosmetic, u: UnlockState): boolean {
  const ach = u.achievements instanceof Set ? u.achievements : new Set(u.achievements);
  const k = c.unlock;
  if ('matches' in k) return (u.matches ?? 0) >= k.matches;
  if ('daily' in k) return u.daily >= k.daily;
  if ('streak' in k) return u.bestStreak >= k.streak;
  return ach.has(k.ach);
}

export function unlockText(c: Cosmetic, en = false): string {
  const k = c.unlock;
  if ('matches' in k) return en ? `Play ${k.matches} part${k.matches > 1 ? 'ies' : 'y'}` : k.matches > 1 ? `${k.matches} Partien spielen` : '1 Partie spielen';
  if ('daily' in k) return en ? `${k.daily} daily challenge${k.daily > 1 ? 's' : ''} done` : `${k.daily} Tagesaufgabe${k.daily > 1 ? 'en' : ''} geschafft`;
  if ('streak' in k) return en ? `${k.streak}-day streak` : `${k.streak} Tage in Folge`;
  return en ? `Achievement: ${k.ach}` : `Abzeichen: ${k.ach}`;
}
