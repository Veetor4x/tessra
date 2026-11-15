import { describe, expect, it } from 'vitest';
import { combine } from './engine';

describe('combine', () => {
  it('returns green with no results', () => {
    expect(combine([])).toEqual({ verdict: 'green', reasons: [] });
  });

  it('worst verdict wins and keeps max 3 reasons', () => {
    const out = combine([
      { verdict: 'amber', reasons: ['a', 'b'] },
      { verdict: 'red', reasons: ['c', 'd'] },
      { verdict: 'green', reasons: [] },
    ]);
    expect(out.verdict).toBe('red');
    expect(out.reasons).toEqual(['a', 'b', 'c']);
  });
});
