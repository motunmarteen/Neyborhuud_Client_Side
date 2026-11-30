import { describe, expect, it } from 'vitest';
import { imOkDue, imOkMessage } from './imOk';

describe("I'm OK", () => {
  it('says what was covered in plain words', () => {
    expect(imOkMessage({ checkIn: false, trip: false, status: true })).toBe("Done: your people see you're safe.");
    expect(imOkMessage({ checkIn: true, trip: true, status: false })).toBe('Done: check-in done and trip timer reset.');
    expect(imOkMessage({ checkIn: true, trip: false, status: true })).toBe("Done: check-in done and your people see you're safe.");
    expect(imOkMessage(null)).toBe("Done. Your people know you're OK.");
  });

  it('is due when a timer is close or something was missed', () => {
    const now = Date.parse('2026-11-30T10:00:00Z');
    expect(imOkDue({}, now)).toBe(false);
    expect(imOkDue({ checkInDue: '2026-11-30T11:00:00Z' }, now)).toBe(false);
    expect(imOkDue({ checkInDue: '2026-11-30T10:05:00Z' }, now)).toBe(true);
    expect(imOkDue({ tripDue: '2026-11-30T09:50:00Z' }, now)).toBe(true);
    expect(imOkDue({ missed: true }, now)).toBe(true);
  });
});
