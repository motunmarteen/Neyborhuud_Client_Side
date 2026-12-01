import { describe, expect, it } from 'vitest';
import { shortPlaceName } from './placeName';

describe('short place names', () => {
  it('street, area and town from address details', () => {
    expect(shortPlaceName({ address: { road: 'Allen Avenue', suburb: 'Oregun', city: 'Ikeja', state: 'Lagos' } })).toBe('Allen Avenue, Oregun, Ikeja');
    expect(shortPlaceName({ name: 'Bodija Market', address: { road: 'Bodija Road', suburb: 'Bodija', city: 'Ibadan' } })).toBe('Bodija Market, Bodija Road, Bodija');
  });
  it('never just "Nigeria", and no postcodes', () => {
    expect(shortPlaceName({ display_name: 'Wuse II, Abuja, Municipal Area Council, Federal Capital Territory, 900288, Nigeria' })).toBe('Wuse II, Abuja, Municipal Area Council');
    expect(shortPlaceName({ display_name: 'Nigeria' })).toBe('');
  });
});
