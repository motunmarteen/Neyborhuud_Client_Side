/**
 * "My people" (Sentinel merge 2, owner 2026-11-30): guardians and circle shown as one list of people,
 * each with two clear permissions. The server keeps the two records apart; this joins them by person.
 *
 * - sos: "Gets my SOS alerts" (guardian: SOS, exact location in emergencies, missed check-ins)
 * - status: "Sees my status" (circle: safe / on the move only, never location)
 * A guardian also sees your status, so `status` is 'included' while sos is on or asked.
 */

import type { CircleMember, GuardianRelationship } from '@/services/safety.service';
import { personName } from '@/lib/personName';

export type Perm = 'on' | 'asked' | 'off';

export type Person = {
  id: string;
  name: string;
  avatarUrl?: string;
  sos: Perm;
  status: Perm | 'included';
  /** Guardian accepted and their phone can get a push right now. */
  alertsReady?: boolean;
  nickname?: string;
  relationshipType?: string;
  /** Temporary guardian end time. */
  expiresAt?: string;
};

type Who = { _id: string; firstName?: string; lastName?: string; username?: string; email?: string; avatarUrl?: string };

const idOf = (v: string | Who | null | undefined) => (typeof v === 'string' ? v : v?._id ?? '');
const objOf = (v: string | Who | null | undefined): Who | null => (v && typeof v === 'object' ? v : null);
const nameOf = (o: Who | null) => personName(o) || (o?.username ? `@${o.username}` : '') || o?.email || 'Someone';

const permOf = (status: string): Perm => (status === 'accepted' ? 'on' : status === 'pending' ? 'asked' : 'off');

export function buildPeople(guardians: GuardianRelationship[], circle: CircleMember[]): Person[] {
  const map = new Map<string, Person>();
  const get = (id: string, o: Who | null) => {
    let p = map.get(id);
    if (!p) {
      p = { id, name: nameOf(o), avatarUrl: o?.avatarUrl, sos: 'off', status: 'off' };
      map.set(id, p);
    } else if (p.name === 'Someone' && o) {
      p.name = nameOf(o);
      p.avatarUrl = p.avatarUrl ?? o.avatarUrl;
    }
    return p;
  };

  for (const g of guardians) {
    if (g.status === 'removed') continue;
    const id = idOf(g.guardianId as string | Who);
    if (!id) continue;
    const p = get(id, objOf(g.guardianId as string | Who));
    const perm = permOf(g.status);
    // A rejected old request must not hide a newer live one.
    if (perm !== 'off' || p.sos === 'off') p.sos = perm === 'on' || p.sos === 'on' ? 'on' : perm === 'asked' || p.sos === 'asked' ? 'asked' : 'off';
    if (perm !== 'off') {
      p.alertsReady = g.status === 'accepted' ? !!g.canReceiveAlerts : undefined;
      p.nickname = g.nickname || p.nickname;
      p.relationshipType = g.relationshipType || p.relationshipType;
      p.expiresAt = g.isTemporary ? g.expiresAt : undefined;
      if (g.nickname) p.name = g.nickname;
    }
  }

  for (const c of circle) {
    if (c.status === 'removed') continue;
    const id = idOf(c.memberId as string | Who);
    if (!id) continue;
    const p = get(id, objOf(c.memberId as string | Who));
    const perm = permOf(c.status);
    if (p.status === 'off' || perm === 'on') p.status = perm === 'off' ? p.status : perm;
  }

  const people = [...map.values()].filter((p) => p.sos !== 'off' || p.status !== 'off');
  for (const p of people) if (p.sos !== 'off') p.status = 'included';
  // People who get SOS alerts first, then status only; asked after accepted; then by name.
  const rank = (p: Person) => (p.sos === 'on' ? 0 : p.sos === 'asked' ? 1 : p.status === 'on' ? 2 : 3);
  return people.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

/** Requests waiting for me, from both kinds, newest first. */
export type Ask = { kind: 'sos' | 'status'; requestId: string; fromId: string; name: string; createdAt: string };

export function buildAsks(guardianRequests: GuardianRelationship[], circleInvites: CircleMember[]): Ask[] {
  const asks: Ask[] = [
    ...guardianRequests
      .filter((r) => r.status === 'pending')
      .map((r) => ({ kind: 'sos' as const, requestId: r._id, fromId: idOf(r.userId as string | Who), name: nameOf(objOf(r.userId as string | Who)), createdAt: r.createdAt })),
    ...circleInvites
      .filter((r) => r.status === 'pending')
      .map((r) => ({ kind: 'status' as const, requestId: r._id, fromId: idOf(r.userId as string | Who), name: nameOf(objOf(r.userId as string | Who)), createdAt: r.createdAt })),
  ];
  return asks.sort((a, b) => Date.parse(b.createdAt || '0') - Date.parse(a.createdAt || '0'));
}

export const askText = (a: Ask) =>
  a.kind === 'sos' ? `${a.name} wants you to get their SOS alerts` : `${a.name} wants to share their status with you`;
