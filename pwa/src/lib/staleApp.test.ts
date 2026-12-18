import { describe, expect, it } from 'vitest';
import { staleDecision } from './staleApp';

describe('staleDecision', () => {
  it('reloads an old copy at once, or later if the person is typing', () => {
    expect(staleDecision('b', 'a', false, null)).toBe('now');
    expect(staleDecision('b', 'a', true, null)).toBe('later');
  });
  it('does nothing when up to date, unknown, or already tried for that version', () => {
    expect(staleDecision('a', 'a', false, null)).toBe('none');
    expect(staleDecision('', 'a', false, null)).toBe('none');
    expect(staleDecision('b', '', false, null)).toBe('none');
    expect(staleDecision('b', 'a', false, 'b')).toBe('none');
  });
});
