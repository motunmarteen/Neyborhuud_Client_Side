import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api-client', () => ({ default: {} }));

import { normalizePlate, platesMatch, rideCar, rideKindLabel } from './ride';

describe('Ride Shield in the app', () => {
  it('matches plates the same way the server does', () => {
    expect(normalizePlate(' lsr-123 ab ')).toBe('LSR123AB');
    expect(platesMatch('LSR-123-AB', 'lsr 123ab')).toBe(true);
    expect(platesMatch('KJA 508 BC', 'KJA SO8 BC')).toBe(true);
    expect(platesMatch('LSR 123 AB', 'EKY 551 KT')).toBe(false);
    expect(platesMatch('LSR', 'LSR')).toBeUndefined();
  });

  it('describes the car plainly', () => {
    expect(rideCar({ kind: 'taxi', colour: 'red', model: 'Toyota Corolla' })).toBe('red Toyota Corolla');
    expect(rideKindLabel('keke')).toBe('Keke');
    expect(rideKindLabel('spaceship')).toBe('Car');
  });
});
