'use client';

/**
 * "My people" (Sentinel merge 2, owner 2026-11-30): one list instead of separate Guardians and Circle
 * tabs. Each person has two switches: "Gets my SOS alerts" (guardian) and "Sees my status" (circle).
 * Turning one on sends the same request as before (they must accept); turning it off removes it.
 * Requests to you from either kind sit in one "Asking you" box at the top.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { safetyService, type CircleMember, type GuardianRelationship } from '@/services/safety.service';
import { askText, buildAsks, buildPeople, type Ask, type Person } from '@/lib/myPeople';
import { extractApiError } from '@/lib/safetyLocation';
import { GuardianInviteCard } from '@/components/sentinel/dashboard/GuardianInviteCard';
import { personName } from '@/lib/personName';

const CARD = 'rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]';
type Linker = { _id: string; firstName: string; lastName: string; username: string; avatarUrl?: string };

const list = <T,>(res: unknown, key: string): T[] => {
  const d = (res as { data?: Record<string, unknown> })?.data ?? (res as Record<string, unknown>);
  const v = d?.[key];
  return Array.isArray(v) ? (v as T[]) : [];
};

function Switch({ on, disabled, label, onClick }: { on: boolean; disabled?: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${on ? 'bg-primary' : 'bg-line'}`}
    >
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  );
}

function Avatar({ name, url }: { name: string; url?: string }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-green-soft text-[15px] font-extrabold text-brand-green-dark" aria-hidden>
      {name.replace('@', '').charAt(0).toUpperCase() || '?'}
    </span>
  );
}

function PermRow({
  title,
  sub,
  state,
  busy,
  onToggle,
  onCancel,
}: {
  title: string;
  sub: string;
  state: Person['sos'] | Person['status'];
  busy: boolean;
  onToggle: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-bold text-navy">{title}</p>
        <p className="text-[12px] leading-snug text-muted">
          {state === 'asked' ? 'Asked. Waiting for them to accept.' : state === 'included' ? 'Included with SOS alerts.' : sub}
        </p>
      </div>
      {state === 'asked' ? (
        <button type="button" disabled={busy} onClick={onCancel} className="h-8 rounded-full bg-background px-3 text-[13px] font-bold text-navy disabled:opacity-50">
          Cancel ask
        </button>
      ) : (
        <Switch on={state === 'on' || state === 'included'} disabled={busy || state === 'included'} label={title} onClick={onToggle} />
      )}
    </div>
  );
}

export function MyPeoplePanel() {
  const qc = useQueryClient();
  const [guardians, setGuardians] = useState<GuardianRelationship[]>([]);
  const [circle, setCircle] = useState<CircleMember[]>([]);
  const [gReq, setGReq] = useState<GuardianRelationship[]>([]);
  const [cReq, setCReq] = useState<CircleMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [linkers, setLinkers] = useState<Linker[] | null>(null);
  const [search, setSearch] = useState('');
  const [more, setMore] = useState({ nickname: '', relationshipType: 'friend' as NonNullable<GuardianRelationship['relationshipType']>, temporary: false, until: '' });

  const load = useCallback(async () => {
    try {
      const [g, c, gi, ci] = await Promise.all([
        safetyService.getGuardians(),
        safetyService.getMyCircle(),
        safetyService.getIncomingGuardianRequests(),
        safetyService.getIncomingCircleInvites(),
      ]);
      setGuardians(list<GuardianRelationship>(g, 'guardians'));
      setCircle(list<CircleMember>(c, 'members'));
      setGReq(list<GuardianRelationship>(gi, 'requests'));
      setCReq(list<CircleMember>(ci, 'invites'));
    } catch (err) {
      toast.error(extractApiError(err, "Couldn't load your people."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const people = useMemo(() => buildPeople(guardians, circle), [guardians, circle]);
  const asks = useMemo(() => buildAsks(gReq, cReq), [gReq, cReq]);

  const act = async (key: string, fn: () => Promise<unknown>, done: string) => {
    setBusy(key);
    try {
      await fn();
      toast.success(done);
      await load();
      void qc.invalidateQueries({ queryKey: ['sentinel'] });
    } catch (err) {
      toast.error(extractApiError(err, 'That did not go through. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  const askSos = (id: string, name: string) =>
    act(
      id,
      () =>
        safetyService.requestGuardian({
          guardianId: id,
          nickname: more.nickname.trim() || undefined,
          relationshipType: more.relationshipType,
          priorityLevel: 1,
          isTemporary: more.temporary,
          expiresAt: more.temporary && more.until ? new Date(more.until).toISOString() : undefined,
        }),
      `Asked ${name} to get your SOS alerts.`,
    );
  const askStatus = (id: string, name: string) => act(id, () => safetyService.inviteToCircle(id), `Asked ${name} to see your status.`);

  const toggleSos = (p: Person) =>
    p.sos === 'on'
      ? act(p.id, () => safetyService.removeGuardian(p.id), `${p.name} no longer gets your SOS alerts.`)
      : askSos(p.id, p.name);
  const toggleStatus = (p: Person) =>
    p.status === 'on'
      ? act(p.id, () => safetyService.removeCircleMember(p.id), `${p.name} no longer sees your status.`)
      : askStatus(p.id, p.name);

  const answer = (a: Ask, yes: boolean) =>
    act(
      a.requestId,
      () =>
        a.kind === 'sos'
          ? safetyService.respondGuardian({ requestId: a.requestId, action: yes ? 'accepted' : 'rejected' })
          : safetyService.respondToCircleInvite(a.requestId, yes ? 'accepted' : 'rejected'),
      yes ? (a.kind === 'sos' ? `You'll get ${a.name}'s SOS alerts.` : `You'll see ${a.name}'s status.`) : 'Declined.',
    );

  const openAdd = async () => {
    setAdding((v) => !v);
    if (linkers) return;
    try {
      setLinkers(list<Linker>(await safetyService.getEligibleLinkers(), 'linkers'));
    } catch {
      setLinkers([]);
    }
  };

  const inList = new Map(people.map((p) => [p.id, p]));
  const q = search.trim().toLowerCase();
  const candidates = (linkers ?? [])
    .filter((l) => {
      const p = inList.get(l._id);
      return !p || p.sos === 'off';
    })
    .filter((l) => !q || `${l.firstName} ${l.lastName} ${l.username}`.toLowerCase().includes(q));

  const alertCount = people.filter((p) => p.sos === 'on').length;
  const askedCount = people.filter((p) => p.sos === 'asked').length;

  return (
    <div className="flex flex-col gap-4">
      {asks.length ? (
        <section className={`${CARD} border-2 border-primary/30`} aria-labelledby="asks-h">
          <h2 id="asks-h" className="font-heading text-base font-extrabold text-navy">Asking you</h2>
          <ul className="mt-2 flex flex-col gap-3">
            {asks.map((a) => (
              <li key={a.requestId} className="flex flex-col gap-2">
                <p className="text-[14px] text-navy">{askText(a)}.</p>
                <p className="text-[12px] text-muted">
                  {a.kind === 'sos'
                    ? 'Your phone rings with where they are if they press SOS. You also hear if they miss a check-in.'
                    : 'You see "safe" or "on the move". Never their location.'}
                </p>
                <div className="flex gap-2">
                  <button type="button" disabled={busy === a.requestId} onClick={() => void answer(a, true)} className="h-9 rounded-full bg-primary px-4 text-sm font-bold text-white disabled:opacity-50">
                    Accept
                  </button>
                  <button type="button" disabled={busy === a.requestId} onClick={() => void answer(a, false)} className="h-9 rounded-full bg-background px-4 text-sm font-bold text-navy disabled:opacity-50">
                    Decline
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className={CARD} aria-labelledby="people-h">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="people-h" className="font-heading text-base font-extrabold text-navy">My people</h2>
            <p className="text-[13px] text-muted">
              {alertCount
                ? `${alertCount} ${alertCount === 1 ? 'person gets' : 'people get'} your SOS alerts.`
                : askedCount
                  ? `${askedCount} asked, waiting to accept. Until someone accepts, no one gets your SOS alerts.`
                  : 'No one gets your SOS alerts yet. Add at least one person.'}
            </p>
          </div>
          <button type="button" onClick={() => void openAdd()} className="h-9 shrink-0 rounded-full bg-primary px-4 text-sm font-bold text-white">
            {adding ? 'Close' : 'Add someone'}
          </button>
        </div>

        {adding ? (
          <div className="mt-3 flex flex-col gap-3 rounded-2xl bg-background p-3">
            <p className="text-[13px] text-navy">People who follow you back. Choose what each one gets.</p>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search people"
              aria-label="Search people"
              className="h-10 rounded-xl bg-white px-3 text-sm text-navy"
            />
            {linkers === null ? (
              <p className="text-[13px] text-muted">Loading…</p>
            ) : candidates.length === 0 ? (
              <p className="text-[13px] text-muted">
                {linkers.length ? 'Everyone who follows you back is already here.' : 'No one follows you back yet. Invite family below, or follow each other first.'}
              </p>
            ) : (
              <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
                {candidates.map((l) => {
                  const name = personName(l) || `@${l.username}`;
                  const p = inList.get(l._id);
                  return (
                    <li key={l._id} className="flex flex-col gap-2 rounded-xl bg-white p-2.5">
                      <span className="flex items-center gap-2">
                        <Avatar name={name} url={l.avatarUrl} />
                        <span className="min-w-0 flex-1 text-[14px] font-bold text-navy">{name}</span>
                      </span>
                      <span className="flex flex-wrap gap-2 pl-12">
                        <button type="button" disabled={busy === l._id} onClick={() => void askSos(l._id, name)} className="h-8 rounded-full bg-primary px-3 text-[12px] font-bold text-white disabled:opacity-50">
                          SOS alerts
                        </button>
                        {!p ? (
                          <button type="button" disabled={busy === l._id} onClick={() => void askStatus(l._id, name)} className="h-8 rounded-full bg-background px-3 text-[12px] font-bold text-navy disabled:opacity-50">
                            Status only
                          </button>
                        ) : null}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <details className="text-[13px] text-navy">
              <summary className="cursor-pointer font-bold">More options for SOS alerts</summary>
              <div className="mt-2 flex flex-col gap-2">
                <input
                  value={more.nickname}
                  onChange={(e) => setMore((m) => ({ ...m, nickname: e.target.value }))}
                  placeholder="Nickname (Mum, Uncle Tunde…)"
                  aria-label="Nickname"
                  maxLength={40}
                  className="h-10 rounded-xl bg-white px-3 text-sm"
                />
                <select
                  value={more.relationshipType}
                  onChange={(e) => setMore((m) => ({ ...m, relationshipType: e.target.value as typeof m.relationshipType }))}
                  aria-label="Relationship"
                  className="h-10 rounded-xl bg-white px-3 text-sm"
                >
                  {['parent', 'spouse', 'sibling', 'friend', 'colleague', 'other'].map((r) => (
                    <option key={r} value={r}>
                      {r.charAt(0).toUpperCase() + r.slice(1)}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={more.temporary} onChange={(e) => setMore((m) => ({ ...m, temporary: e.target.checked }))} className="h-5 w-5" />
                  Only for a while (for a trip or a visit)
                </label>
                {more.temporary ? (
                  <input
                    type="datetime-local"
                    value={more.until}
                    onChange={(e) => setMore((m) => ({ ...m, until: e.target.value }))}
                    aria-label="Until"
                    className="h-10 rounded-xl bg-white px-3 text-sm"
                  />
                ) : null}
              </div>
            </details>
          </div>
        ) : null}

        {loading ? (
          <div className="mt-3 h-20 animate-pulse rounded-2xl bg-background" />
        ) : people.length === 0 ? (
          <p className="mt-3 text-[14px] text-muted">No one yet. Tap Add someone.</p>
        ) : (
          <ul className="mt-3 flex flex-col divide-y divide-line">
            {people.map((p) => (
              <li key={p.id} className="flex flex-col gap-3 py-3">
                <div className="flex items-center gap-3">
                  <Avatar name={p.name} url={p.avatarUrl} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-extrabold text-navy">{p.name}</p>
                    <p className="text-[12px] text-muted">
                      {[p.relationshipType && p.sos !== 'off' ? p.relationshipType.charAt(0).toUpperCase() + p.relationshipType.slice(1) : '', p.expiresAt ? `until ${new Date(p.expiresAt).toLocaleDateString()}` : '']
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  {p.sos === 'on' ? (
                    p.alertsReady ? (
                      <span className="rounded-full bg-green-soft px-2 py-0.5 text-[11px] font-bold text-brand-green-dark">Alerts reach their phone</span>
                    ) : (
                      <span className="rounded-full bg-amber-soft px-2 py-0.5 text-[11px] font-bold text-navy">Alerts not on yet</span>
                    )
                  ) : null}
                </div>
                <PermRow
                  title="Gets my SOS alerts"
                  sub="Rings their phone with where you are. Also told if you miss a check-in."
                  state={p.sos}
                  busy={busy === p.id}
                  onToggle={() => void toggleSos(p)}
                  onCancel={() => void act(p.id, () => safetyService.removeGuardian(p.id), 'Ask cancelled.')}
                />
                <PermRow
                  title="Sees my status"
                  sub='"Safe" or "on the move". Never your location.'
                  state={p.status}
                  busy={busy === p.id}
                  onToggle={() => void toggleStatus(p)}
                  onCancel={() => void act(p.id, () => safetyService.removeCircleMember(p.id), 'Ask cancelled.')}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <GuardianInviteCard />
    </div>
  );
}
