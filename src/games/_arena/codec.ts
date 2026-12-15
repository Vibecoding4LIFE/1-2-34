// Compact snapshot helpers: quantise to ints (short JSON), flat arrays instead of objects.

export const POS_Q = 16;     // position: 1/16 unit
export const VEL_Q = 4;      // velocity: 1/4 unit/s
export const ANG_Q = 32;     // angle: 1/32 rad (stored as an int, 0..201)

export const qi = (v: number, scale: number): number => Math.round(v * scale);
export const dq = (i: number, scale: number): number => i / scale;
export const qAngle = (a: number): number => {
  const t = a - Math.floor(a / 6.283185307179586) * 6.283185307179586;
  return Math.round(t * ANG_Q) % 202;
};
export const dqAngle = (i: number): number => i / ANG_Q;
export const jsonSize = (v: unknown): number => JSON.stringify(v).length;
export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && Math.floor(v) === v;
