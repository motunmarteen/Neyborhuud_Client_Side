import { describe, expect, it } from 'vitest';
import { personName } from './personName';

describe('personName', () => {
  it('Surname, Middle (other) name, First name, capitalised', () => {
    expect(personName({ firstName: 'mUbaraq', middleName: 'motun', lastName: 'marteen' })).toBe('Marteen Motun Mubaraq');
    expect(personName({ firstName: 'ada', lastName: 'okafor' })).toBe('Okafor Ada');
    expect(personName({ firstName: 'Musa' })).toBe('Musa');
    expect(personName(undefined)).toBe('');
  });
});
