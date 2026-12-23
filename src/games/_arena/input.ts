// Shared client->host input format for the arena games (reliable, batched, only sent on change):
//   { x: -16..16, y: -16..16, a?: n, b?: n, u?: -16..16, v?: -16..16 }   u/v = aim of the last press
// x/y = joystick in 1/16 steps; a/b = cumulative press counters (idempotent: a batch may carry several presses,
// the host reacts to "counter grew", never trusts more than +MAX_JUMP per message).
import { clamp, isInt } from './codec';

export interface InputSlot { sx: number; sy: number; a: number; b: number; pa: number; pb: number; /** direction of the last press from the aiming stick, 0/0 = none */ ux: number; uy: number }
export const newSlot = (): InputSlot => ({ sx: 0, sy: 0, a: 0, b: 0, pa: 0, pb: 0, ux: 0, uy: 0 });
const MAX_JUMP = 4;

/** Validates a raw message into the slot. Returns false when it is junk. pa/pb = presses not yet consumed by the host sim. */
export function applyInput(slot: InputSlot, raw: unknown): boolean {
  if (typeof raw !== 'object' || raw === null) return false;
  const m = raw as { x?: unknown; y?: unknown; a?: unknown; b?: unknown; u?: unknown; v?: unknown };
  let ok = false;
  if (isInt(m.x) && isInt(m.y)) {
    let x = clamp(m.x, -16, 16) / 16, y = clamp(m.y, -16, 16) / 16;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    slot.sx = x; slot.sy = y; ok = true;
  }
  if (isInt(m.a) && m.a > slot.a) { const u = isInt(m.u) && isInt(m.v) ? clamp(m.u, -16, 16) : 0, v = isInt(m.u) && isInt(m.v) ? clamp(m.v, -16, 16) : 0, l = Math.hypot(u, v); slot.ux = l > 3 ? u / l : 0; slot.uy = l > 3 ? v / l : 0; }
  if (isInt(m.a) && m.a >= 0 && m.a > slot.a) { slot.pa += Math.min(MAX_JUMP, m.a - slot.a); slot.a = m.a; ok = true; }
  if (isInt(m.b) && m.b >= 0 && m.b > slot.b) { slot.pb += Math.min(MAX_JUMP, m.b - slot.b); slot.b = m.b; ok = true; }
  return ok;
}
/** Consume one pending press of button a. */
export function takeA(slot: InputSlot): boolean { if (slot.pa > 0) { slot.pa = 0; return true; } return false; }
export function takeB(slot: InputSlot): boolean { if (slot.pb > 0) { slot.pb = 0; return true; } return false; }

/** Quantise a joystick vector to the wire format. */
export function quantStick(x: number, y: number): [number, number] {
  return [Math.round(clamp(x, -1, 1) * 16), Math.round(clamp(y, -1, 1) * 16)];
}
