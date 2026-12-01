import { describe, expect, it } from 'vitest';
import { rankPlaces, shortPlaceName } from './placeName';

describe('short place names', () => {
  it('street, area and town from address details', () => {
    expect(shortPlaceName({ address: { road: 'Allen Avenue', suburb: 'Oregun', city: 'Ikeja', state: 'Lagos' } })).toBe('Allen Avenue, Oregun, Ikeja');
    expect(shortPlaceName({ name: 'Bodija Market', address: { road: 'Bodija Road', suburb: 'Bodija', city: 'Ibadan' } })).toBe('Bodija Market, Bodija Road, Bodija');
  });
  it('cuts a name that holds a whole address', () => {
    expect(shortPlaceName({ name: 'Olive Pry Health Centre, iso pako, Bodija', address: { road: 'Lagos-Ibadan Expressway', suburb: 'Bodija', city: 'Ibadan' } })).toBe('Olive Pry Health Centre, Lagos-Ibadan Expressway, Bodija');
  });

  it('areas and towns come before single buildings', () => {
    const r = rankPlaces([{ addresstype: 'amenity', n: 1 }, { addresstype: 'suburb', n: 2 }, { addresstype: 'road', n: 3 }] as any[]);
    expect(r.map((x: any) => x.n)).toEqual([2, 3, 1]);
  });

  it('never just "Nigeria", and no postcodes', () => {
    expect(shortPlaceName({ display_name: 'Wuse II, Abuja, Municipal Area Council, Federal Capital Territory, 900288, Nigeria' })).toBe('Wuse II, Abuja, Municipal Area Council');
    expect(shortPlaceName({ display_name: 'Nigeria' })).toBe('');
  });
});
