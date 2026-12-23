// Local player profile (name/emoji/colour) – saved per device.
import type { Profile } from './types';
import { AVATAR_COLORS, AVATAR_EMOJIS, currentColor } from './defaults';
import { loadJson, saveJson } from './storage';
import { FACE_COUNT, FACE_EMOJIS, SHAPE_COUNT, figureOf, accOf } from './figure';

const ADJ = ['Flotter', 'Wilder', 'Cooler', 'Lauter', 'Flinker', 'Kluger', 'Mutiger', 'Frecher', 'Bunter', 'Wackeliger'];
const NOUN = ['Fuchs', 'Pinguin', 'Panda', 'Blitz', 'Keks', 'Drache', 'Tiger', 'Pilot', 'Waschbär', 'Käfer'];
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

export function randomProfile(): Profile {
  const face = Math.floor(Math.random() * FACE_COUNT);
  return { name: `${pick(ADJ)} ${pick(NOUN)}`.slice(0, 16), emoji: FACE_EMOJIS[face], face, shape: Math.floor(Math.random() * SHAPE_COUNT), color: pick(AVATAR_COLORS) };
}

export function cleanName(n: string): string {
  return n.replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
}

/** Returns the saved profile or null (first start -> ask the player). */
export function loadProfile(): Profile | null {
  const p = loadJson<Partial<Profile> | null>('profile', null);
  if (!p || typeof p.name !== 'string' || !p.name) return null;
  const emoji = p.emoji || AVATAR_EMOJIS[0];
  const fig = figureOf({ emoji, color: p.color || AVATAR_COLORS[0], shape: p.shape, face: p.face }); // old saved profiles (emoji only) get a stable shape/face
  const out: Profile = { name: cleanName(p.name), emoji: FACE_EMOJIS[fig.face], color: p.color ? currentColor(p.color) : AVATAR_COLORS[0], shape: fig.shape, face: fig.face };
  if (accOf(p) >= 0) out.acc = accOf(p);
  if (p.hat) out.hat = p.hat; if (p.glasses) out.glasses = p.glasses; if (p.neck) out.neck = p.neck; if (p.frame) out.frame = p.frame; if (p.fx) out.fx = p.fx;
  return out;
}
export const saveProfile = (p: Profile): void => { saveJson('profile', p); };
