import { describe, expect, it } from 'vitest';
import { lessonBySlug } from './firstAid';
import { WITNESS_KINDS, postSeverity, witnessPost } from './witness';

describe('someone else needs help', () => {
  it('every first-aid link points at a real lesson', () => {
    for (const k of WITNESS_KINDS) for (const s of k.lessons) expect(lessonBySlug(s), `${k.id} → ${s}`).toBeTruthy();
  });

  it('tells neighbours by default only when they are in danger too', () => {
    const on = WITNESS_KINDS.filter((k) => k.tellByDefault).map((k) => k.id);
    expect(on).toEqual(['fire', 'robbery', 'kidnapping', 'flood']);
  });

  it('writes a plain neighbour alert', () => {
    expect(witnessPost('fire', '', 'Ojo market')).toEqual({
      title: 'Fire near Ojo market',
      body: 'Fire happening now near Ojo market. Stay safe and call 112 if you can help.',
    });
    expect(witnessPost('other', 'Gas smell on our street').title).toBe('Emergency nearby');
    expect(witnessPost('other', 'Gas smell on our street').body).toBe('Gas smell on our street');
  });

  it('maps severity to what neighbour alerts accept', () => {
    expect(postSeverity('high')).toBe('medium');
    expect(postSeverity('critical')).toBe('critical');
  });
});
