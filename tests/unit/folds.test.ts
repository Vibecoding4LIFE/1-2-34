import { describe, expect, it } from 'vitest';
import { FOLD_NAMES, nextFold } from '../../src/ui/folds';
describe('paper transitions', () => {
  it('never repeat directly and all of them come up', () => {
    const seen = Array.from({ length: 200 }, () => nextFold());
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]);
    for (let i = 0; i < 200; i += FOLD_NAMES.length) expect(new Set(seen.slice(i, i + FOLD_NAMES.length)).size).toBe(FOLD_NAMES.length);
  });
});
