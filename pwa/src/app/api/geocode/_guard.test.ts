import { describe, expect, it } from 'vitest';
import { clampInt } from './_guard';

describe('geocode settings', () => {
  it('a missing setting uses the default (street level, 5 matches), not 0', () => {
    expect(clampInt(null, 0, 18, 18)).toBe(18);
    expect(clampInt('', 1, 10, 5)).toBe(5);
    expect(clampInt('  ', 1, 10, 5)).toBe(5);
  });
  it('given values are kept inside the limits', () => {
    expect(clampInt('12', 0, 18, 18)).toBe(12);
    expect(clampInt('40', 1, 10, 5)).toBe(10);
    expect(clampInt('abc', 1, 10, 5)).toBe(5);
  });
});
