import { describe, expect, it } from 'vitest';
import { hasVerifiedTick } from './verifiedAccounts';

describe('hasVerifiedTick', () => {
  it('only listed usernames get the tick', () => {
    expect(hasVerifiedTick('drlaja')).toBe(true);
    expect(hasVerifiedTick('DrLaja')).toBe(true);
    expect(hasVerifiedTick('@drlaja')).toBe(true);
    expect(hasVerifiedTick('motunmarteen')).toBe(true);
    expect(hasVerifiedTick('motun')).toBe(false);
    expect(hasVerifiedTick('drlaja2')).toBe(false);
    expect(hasVerifiedTick('someone')).toBe(false);
    expect(hasVerifiedTick('')).toBe(false);
    expect(hasVerifiedTick(undefined)).toBe(false);
  });
});
