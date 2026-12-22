import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { drawContoured } from '../../src/core/contour';

const fake = () => ({ drawImage: vi.fn(), fillRect: vi.fn(), getTransform: () => ({ a: 40, b: 0 }) });
describe('contour', () => {
  let baked = 0;
  beforeEach(() => { baked = 0; vi.stubGlobal('document', { createElement: () => { baked++; return { width: 0, height: 0, getContext: fake }; } }); });
  afterEach(() => vi.unstubAllGlobals());
  it('draws tiny sizes too (games that calculate in cells), centred on the picture', () => {
    const g = fake(), im = { width: 128, height: 128 };
    drawContoured(g as never, im as never, 2, 3, 0.9, 0.9);
    expect(g.drawImage).toHaveBeenCalledTimes(1);
    const [, x, y, w, h] = g.drawImage.mock.calls[0];
    expect(x).toBeLessThan(2); expect(y).toBeLessThan(3); expect(x + w / 2).toBeCloseTo(2.45); expect(y + h / 2).toBeCloseTo(3.45);
  });
  it('paints every size only once and ignores empty boxes', () => {
    const g = fake(), im = { width: 128, height: 64 };
    drawContoured(g as never, im as never, 0, 0, 2, 1); const n = baked;
    for (let i = 0; i < 50; i++) drawContoured(g as never, im as never, i, 0, 2 + i * 0.001, 1);
    expect(baked).toBe(n); g.drawImage.mockClear();
    drawContoured(g as never, im as never, 0, 0, 0, 1); expect(g.drawImage).not.toHaveBeenCalled();
  });
});
