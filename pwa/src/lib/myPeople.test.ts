import { describe, expect, it } from 'vitest';
import type { CircleMember, GuardianRelationship } from '@/services/safety.service';
import { askText, buildAsks, buildPeople } from './myPeople';

const g = (id: string, status: string, extra: Partial<GuardianRelationship> = {}) =>
  ({ _id: `g-${id}-${status}`, userId: 'me', guardianId: { _id: id, firstName: id.toUpperCase() }, priorityLevel: 1, isTemporary: false, status, createdAt: '2026-11-30T10:00:00Z', ...extra }) as GuardianRelationship;
const c = (id: string, status: string) =>
  ({ _id: `c-${id}`, userId: 'me', memberId: { _id: id, firstName: id.toUpperCase() }, status, createdAt: '2026-11-30T10:00:00Z' }) as CircleMember;

describe('My people', () => {
  it('joins guardians and circle by person', () => {
    const people = buildPeople([g('ada', 'accepted', { canReceiveAlerts: true })], [c('ada', 'accepted'), c('bayo', 'accepted')]);
    expect(people.map((p) => [p.id, p.sos, p.status])).toEqual([
      ['ada', 'on', 'included'],
      ['bayo', 'off', 'on'],
    ]);
    expect(people[0].alertsReady).toBe(true);
  });

  it('shows asked, hides rejected and removed', () => {
    const people = buildPeople([g('ada', 'pending'), g('chi', 'rejected'), g('dayo', 'removed')], [c('eze', 'pending'), c('chi', 'rejected')]);
    expect(people.map((p) => [p.id, p.sos, p.status])).toEqual([
      ['ada', 'asked', 'included'],
      ['eze', 'off', 'asked'],
    ]);
  });

  it('a newer request wins over an old rejected one', () => {
    const people = buildPeople([g('ada', 'rejected'), g('ada', 'pending')], []);
    expect(people[0].sos).toBe('asked');
  });

  it('uses the nickname and keeps temporary end time', () => {
    const [p] = buildPeople([g('ada', 'accepted', { nickname: 'Mum', isTemporary: true, expiresAt: '2026-12-01T00:00:00Z' })], []);
    expect(p.name).toBe('Mum');
    expect(p.expiresAt).toBe('2026-12-01T00:00:00Z');
  });

  it('lists requests to me from both kinds, newest first, in plain words', () => {
    const asks = buildAsks(
      [{ ...g('x', 'pending'), userId: { _id: 'ada', firstName: 'Ada' }, createdAt: '2026-11-30T09:00:00Z' } as GuardianRelationship],
      [{ ...c('y', 'pending'), userId: { _id: 'bayo', firstName: 'Bayo' }, createdAt: '2026-11-30T11:00:00Z' } as CircleMember],
    );
    expect(asks.map(askText)).toEqual(['Bayo wants to share their status with you', 'Ada wants you to get their SOS alerts']);
  });
});
