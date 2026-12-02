'use client';

/**
 * Huud Watch (owner 2026-11-29): neighbours who volunteer to keep an eye on their street. The
 * server already supported joining, the roster and leaving, but the app only showed a count, so
 * nobody could join. Joining needs a verified home: by NIPOST location/postcode, or (new) by two
 * verified neighbours vouching. Members see call signs and names only, never home addresses.
 */

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { Button } from '@/components/ui/Button';
import { FilterChip } from '@/components/ui/Chip';
import { ErrorState } from '@/components/ui/ErrorState';
import { useStarted } from '@/hooks/useStarted';
import { useClientAuthUser } from '@/hooks/useClientAuthUser';
import { glassField, glassLabel } from '@/lib/glass-form-styles';
import { getErrorMessage } from '@/lib/error-handler';
import { huudWatchService, type VouchRequest, type WatchMember } from '@/services/huudWatch.service';
import { HomeProofCard } from '@/components/safety/HomeProofCard';

const CARD = 'rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]';
const RADII = [
  { m: 300, label: '300 m' },
  { m: 500, label: '500 m' },
  { m: 1000, label: '1 km' },
];

function memberName(m: WatchMember): string {
  const u = typeof m.userId === 'object' ? m.userId : null;
  const name = u ? `${u.firstName ?? ''} ${(u.lastName ?? '').slice(0, 1)}${u.lastName ? '.' : ''}`.trim() : '';
  return m.callSign ? `${m.callSign}${name ? ` · ${name}` : ''}` : name || 'Neighbour';
}

function position(): Promise<{ latitude: number; longitude: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
    );
  });
}

function VouchRow({ r, onDone }: { r: VouchRequest; onDone: () => void }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const first = r.person?.name.split(' ')[0] || 'them';
  const vouch = async () => {
    setBusy(true);
    try {
      const res = await huudWatchService.vouch(r.id);
      toast.success(res.data?.status === 'verified' ? `${first}'s home is now verified` : `Thanks. ${first} has ${res.data?.vouches ?? 1} of ${r.needed}.`);
      onDone();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
      setSure(false);
    }
  };
  return (
    <li className="flex flex-col gap-2 border-b border-line/60 py-3 last:border-0">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold text-navy">{r.person?.name ?? 'A neighbour'}</p>
          <p className="text-[13px] text-muted">
            {r.vouches} of {r.needed} vouches{r.person?.username ? ` · @${r.person.username}` : ''}
          </p>
        </div>
        {r.youVouched ? (
          <span className="rounded-full bg-green-soft px-3 py-1 text-[13px] font-bold text-brand-green-dark">You vouched</span>
        ) : !sure ? (
          <Button size="sm" variant="soft" onClick={() => setSure(true)}>
            Vouch
          </Button>
        ) : null}
      </div>
      {sure ? (
        <div className="rounded-2xl bg-amber-soft p-3">
          <p className="text-[13px] font-semibold text-navy">
            Only vouch if you know {first} really lives in this community. Your name is recorded with the vouch.
          </p>
          <div className="mt-2 flex gap-2">
            <Button size="sm" loading={busy} onClick={() => void vouch()}>
              Yes, I know they live here
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setSure(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

export default function HuudWatchPage() {
  const started = useStarted();
  const { user } = useClientAuthUser();
  const qc = useQueryClient();
  const [callSign, setCallSign] = useState('');
  const [radius, setRadius] = useState(500);
  const [postcode, setPostcode] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [verifyNote, setVerifyNote] = useState<string | null>(null);
  const [alertText, setAlertText] = useState('');
  const [alertWhere, setAlertWhere] = useState('');
  const [alertLevel, setAlertLevel] = useState<'medium' | 'high' | 'critical'>('high');

  const roster = useQuery({ queryKey: ['huud-watch-roster'], queryFn: async () => (await huudWatchService.roster()).data, enabled: started && !!user, retry: false });
  const mine = useQuery({ queryKey: ['address-vouch-mine'], queryFn: async () => (await huudWatchService.myVouch()).data, enabled: started && !!user });
  const alerts = useQuery({
    queryKey: ['huud-watch-alerts'],
    queryFn: async () => {
      const d = (await huudWatchService.recentAlerts()).data as unknown;
      const list = Array.isArray(d) ? d : ((d as { data?: unknown[] })?.data ?? (d as { notifications?: unknown[] })?.notifications ?? []);
      return list as import('@/services/huudWatch.service').WatchAlertNote[];
    },
    enabled: started && !!user,
  });
  const requests = useQuery({ queryKey: ['address-vouch-requests'], queryFn: async () => (await huudWatchService.vouchRequests()).data, enabled: started && !!user });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['huud-watch-roster'] });
    void qc.invalidateQueries({ queryKey: ['address-vouch-mine'] });
    void qc.invalidateQueries({ queryKey: ['address-vouch-requests'] });
    void qc.invalidateQueries({ queryKey: ['huud-watch-alerts'] });
  };
  const run = async (key: string, fn: () => Promise<unknown>, ok?: string) => {
    setBusy(key);
    try {
      await fn();
      if (ok) toast.success(ok);
      refresh();
    } catch (e) {
      const msg = getErrorMessage(e);
      if (key === 'verify') setVerifyNote(msg);
      else toast.error(msg);
    } finally {
      setBusy(null);
    }
  };

  const myId = user?.id ? String(user.id) : '';
  const me = roster.data?.members.find((m) => String(typeof m.userId === 'object' ? m.userId._id : m.userId) === myId);
  // "Leave" on the server means going off duty; the membership stays (2026-11-29).
  const onDuty = me?.status === 'active';
  const homeVerified = !!mine.data?.homeVerified;
  const req = mine.data?.request;

  const verifyHere = () =>
    run('verify', async () => {
      setVerifyNote(null);
      const pos = await position();
      if (!pos) throw new Error('Turn on location and stand at your home to verify it.');
      await huudWatchService.verifyHome({ ...pos, ...(postcode.trim() ? { postcode: postcode.trim() } : {}) });
    }, 'Your home is verified');

  return (
    <AppBrowseLayout maxWidth="680">
      <div className="flex flex-col gap-4">
        <section className={CARD}>
          <h1 className="font-heading text-[20px] font-extrabold text-navy">Huud Watch</h1>
          <p className="mt-1 text-[14px] leading-relaxed text-muted">
            Neighbours who keep an eye on the street and help each other. Members see call signs and names,
            never home addresses. In danger yourself? Use SOS.
          </p>
          {roster.data ? (
            <p className="mt-3 text-[14px] font-bold text-navy">
              {roster.data.totalEnrolled} {roster.data.totalEnrolled === 1 ? 'watcher' : 'watchers'} here · {roster.data.activeOnDuty} on duty now
            </p>
          ) : null}
        </section>

        <section className={CARD}>
          {!started || mine.isLoading ? (
            <div className="h-24 animate-pulse rounded-2xl bg-background motion-reduce:animate-none" aria-hidden />
          ) : me ? (
            <div className="flex flex-col gap-3">
              <h2 className="font-heading text-base font-extrabold text-navy">
                {onDuty ? "You're on duty" : "You're on Huud Watch, off duty"}
              </h2>
              <p className="text-[14px] text-muted">
                {me.callSign ? `Call sign ${me.callSign}. ` : ''}Patrol area {me.patrolRadiusMeters ?? 500} m.
                {onDuty ? ' Other watchers can see you are on duty.' : ' Go on duty when you can keep an eye out.'}
              </p>
              {onDuty ? (
                <Button variant="secondary" loading={busy === 'leave'} onClick={() => void run('leave', () => huudWatchService.leave(), "You're off duty")}>
                  Go off duty
                </Button>
              ) : (
                <Button loading={busy === 'join'} onClick={() => void run('join', () => huudWatchService.join({ callSign: me.callSign, patrolRadiusMeters: me.patrolRadiusMeters }), "You're on duty")}>
                  Go on duty
                </Button>
              )}
            </div>
          ) : homeVerified ? (
            <div className="flex flex-col gap-3">
              <h2 className="font-heading text-base font-extrabold text-navy">Join Huud Watch</h2>
              <label className={glassLabel} htmlFor="callsign">Call sign (optional)</label>
              <input id="callsign" className={glassField} maxLength={20} value={callSign} onChange={(e) => setCallSign(e.target.value)} placeholder="e.g. Eagle 3" />
              <p className={glassLabel}>How far you&apos;ll look out</p>
              <div className="flex flex-wrap gap-2">
                {RADII.map((r) => (
                  <FilterChip key={r.m} active={radius === r.m} onClick={() => setRadius(r.m)}>
                    {r.label}
                  </FilterChip>
                ))}
              </div>
              <Button fullWidth loading={busy === 'join'} onClick={() => void run('join', () => huudWatchService.join({ callSign: callSign.trim() || undefined, patrolRadiusMeters: radius }), "You're on Huud Watch")}>
                Join Huud Watch
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <h2 className="font-heading text-base font-extrabold text-navy">First, verify your home</h2>
              <p className="text-[14px] text-muted">So everyone on the watch really lives here.</p>
              <label className={glassLabel} htmlFor="postcode">NIPOST digital postcode (optional)</label>
              <input id="postcode" className={glassField} maxLength={20} value={postcode} onChange={(e) => setPostcode(e.target.value.toUpperCase())} placeholder="Find yours at postcode.gov.ng" />
              <Button fullWidth loading={busy === 'verify'} onClick={() => void verifyHere()}>
                I&apos;m at home: verify my location
              </Button>
              {verifyNote ? <p className="rounded-2xl bg-amber-soft p-3 text-[13px] font-semibold text-navy">{verifyNote}</p> : null}
              <div className="mt-1 border-t border-line/60 pt-3">
                <h3 className="text-[15px] font-bold text-navy">No NIPOST record?</h3>
                {req && req.status === 'open' ? (
                  <>
                    <p className="mt-1 text-[14px] text-muted">
                      Waiting for neighbours: {req.vouches} of {req.needed} have vouched. Verified neighbours in your community see your request.
                    </p>
                    <Button size="sm" variant="secondary" className="mt-2" loading={busy === 'cancel'} onClick={() => void run('cancel', () => huudWatchService.cancelVouch())}>
                      Cancel request
                    </Button>
                  </>
                ) : (
                  <>
                    <p className="mt-1 text-[14px] text-muted">
                      Ask neighbours to vouch. Two verified neighbours in your community (or one Level 5 neighbour) is enough.
                    </p>
                    <Button size="sm" variant="soft" className="mt-2" loading={busy === 'ask'} onClick={() => void run('ask', () => huudWatchService.askVouch(), 'Request sent to verified neighbours')}>
                      Ask neighbours to vouch
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Extra home proofs: night check-ins and utility bill (2026-12-02). */}
        {started && user ? <HomeProofCard onChanged={refresh} /> : null}

        {me && onDuty ? (
          <section className={CARD}>
            <h2 className="font-heading text-base font-extrabold text-navy">Send a watch alert</h2>
            <p className="mt-1 text-[13px] text-muted">Goes to every watcher on duty here. Someone in danger right now? Use SOS.</p>
            <label className={`${glassLabel} mt-3 block`} htmlFor="alert-text">What&apos;s happening</label>
            <textarea id="alert-text" className={glassField} rows={3} maxLength={500} value={alertText} onChange={(e) => setAlertText(e.target.value)} placeholder="e.g. Strange car parked by the school gate, 2 men inside" />
            <label className={`${glassLabel} mt-2 block`} htmlFor="alert-where">Where (optional)</label>
            <input id="alert-where" className={glassField} maxLength={120} value={alertWhere} onChange={(e) => setAlertWhere(e.target.value)} placeholder="e.g. Market road junction" />
            <div className="mt-3 flex flex-wrap gap-2">
              {([['medium', 'Heads up'], ['high', 'Serious'], ['critical', 'Urgent']] as const).map(([v, label]) => (
                <FilterChip key={v} active={alertLevel === v} onClick={() => setAlertLevel(v)}>
                  {label}
                </FilterChip>
              ))}
            </div>
            <Button
              className="mt-3"
              fullWidth
              loading={busy === 'alert'}
              disabled={alertText.trim().length < 5}
              onClick={() =>
                void run(
                  'alert',
                  async () => {
                    const r = await huudWatchService.sendAlert({ message: alertText.trim(), severity: alertLevel, locationText: alertWhere.trim() || undefined });
                    setAlertText('');
                    setAlertWhere('');
                    const n = (r.data as { dispatchedCount?: number } | undefined)?.dispatchedCount ?? 0;
                    toast.success(n > 0 ? `Sent to ${n} watcher${n === 1 ? '' : 's'}` : 'Sent. No other watchers are on duty right now.');
                  },
                )
              }
            >
              Send watch alert
            </Button>
          </section>
        ) : null}

        {(alerts.data?.length ?? 0) > 0 ? (
          <section className={CARD}>
            <h2 className="font-heading text-base font-extrabold text-navy">Recent watch alerts</h2>
            <ul className="mt-1">
              {alerts.data!.map((a) => (
                <li key={a._id} className="border-b border-line/60 py-2.5 last:border-0">
                  <p className="text-[14px] font-bold text-navy">{a.title}</p>
                  <p className="text-[14px] text-muted">{a.body || a.message}</p>
                  <p className="text-[12px] text-muted">{new Date(a.createdAt).toLocaleString('en-NG', { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short' })}</p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {requests.data?.canVouch && requests.data.requests.length > 0 ? (
          <section className={CARD}>
            <h2 className="font-heading text-base font-extrabold text-navy">Neighbours asking you to vouch</h2>
            <ul className="mt-1">
              {requests.data.requests.map((r) => (
                <VouchRow key={r.id} r={r} onDone={refresh} />
              ))}
            </ul>
          </section>
        ) : null}

        <section className={CARD}>
          <h2 className="font-heading text-base font-extrabold text-navy">On watch here</h2>
          {roster.isError ? (
            <ErrorState title="Can't load the watch" description={getErrorMessage(roster.error)} onRetry={() => void roster.refetch()} />
          ) : (roster.data?.members.length ?? 0) === 0 ? (
            <p className="mt-1 text-[14px] text-muted">Nobody has joined yet in your community. You could be the first.</p>
          ) : (
            <ul className="mt-1">
              {roster.data!.members.map((m) => (
                <li key={m._id} className="flex items-center justify-between gap-2 border-b border-line/60 py-2.5 last:border-0">
                  <span className="truncate text-[15px] font-bold text-navy">{memberName(m)}</span>
                  <span className={`rounded-full px-3 py-1 text-[12px] font-bold ${m.status === 'active' ? 'bg-green-soft text-brand-green-dark' : 'bg-background text-muted'}`}>
                    {m.status === 'active' ? 'On duty' : m.status === 'off_duty' ? 'Off duty' : m.status.replace('_', ' ')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppBrowseLayout>
  );
}
