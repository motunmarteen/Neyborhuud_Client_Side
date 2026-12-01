/**
 * Short, readable place names from map lookups (owner 2026-12-01: trips said only "Nigeria").
 * "Allen Avenue, Oregun, Alausa, Ikeja, Lagos, 100282, Nigeria" → "Allen Avenue, Oregun, Ikeja".
 */

type Addr = {
  road?: string;
  house_number?: string;
  amenity?: string;
  building?: string;
  shop?: string;
  neighbourhood?: string;
  suburb?: string;
  quarter?: string;
  village?: string;
  town?: string;
  city?: string;
  city_district?: string;
  county?: string;
  state?: string;
};

export function shortPlaceName(r: { display_name?: string; name?: string; address?: Addr } | null | undefined): string {
  if (!r) return '';
  const a = r.address ?? {};
  const place = r.name && r.name !== a.road ? r.name : a.amenity || a.building || a.shop || '';
  const street = a.road ? `${a.house_number ? `${a.house_number} ` : ''}${a.road}` : '';
  const area = a.neighbourhood || a.suburb || a.quarter || a.village || '';
  const town = a.city || a.town || a.city_district || a.county || a.state || '';
  const parts = [place, street, area, town].filter(Boolean);
  const unique = parts.filter((p, i) => parts.findIndex((q) => q.toLowerCase() === p.toLowerCase()) === i);
  if (unique.length) return unique.slice(0, 3).join(', ');
  // No address details: the first three parts of the full name, never a lone country.
  const bits = (r.display_name ?? '').split(',').map((s) => s.trim()).filter((s) => s && s !== 'Nigeria' && !/^\d{5,6}$/.test(s));
  return bits.slice(0, 3).join(', ');
}
