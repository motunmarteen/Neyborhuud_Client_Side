'use client';

/**
 * Road Watch (Ride Shield part 6, owner 2026-12-01): what travellers say is on the road near you, and a
 * quick way to report it. "Still there" keeps a report alive; two "gone" clear it. Reporters are never
 * shown, only how many travellers confirmed it.
 */

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { getGeolocation } from '@/lib/nativeGeolocation';
import { extractApiError } from '@/lib/safetyLocation';
import { formatTimeAgo } from '@/utils/timeAgo';
import { safetyService, type RoadHazard } from '@/services/safety.service';

const CARD = 'rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]';

const HAZARDS: { id: RoadHazard['kind']; icon: string; label: string }[] = [
  { id: 'crash', icon: '🚗', label: 'Crash' },
  { id: 'go_slow', icon: '🐢', label: 'Go-slow' },
  { id: 'flood', icon: '🌊', label: 'Flood' },
  { id: 'checkpoint', icon: '🛑', label: 'Checkpoint' },
  { id: 'robbery', icon: '⚠️', label: 'Robbery' },
  { id: 'protest', icon: '📢', label: 'Protest' },
  { id: 'bad_road', icon: '🕳️', label: 'Bad road' },
  { id: 'breakdown', icon: '🛻', label: 'Broken-down vehicle' },
  { id: 'fire', icon: '🔥', label: 'Fire' },
  { id: 'other', icon: '❓', label: 'Other' },
];
const icon = (k: string) => HAZARDS.find((h) => h.id === k)?.icon ?? '❓';

function here(): Promise<{ latitude: number; longitude: number } | null> {
  const geo = getGeolocation();
  if (!geo) return Promise.resolve(null);
  return new Promise((resolve) => {
    geo.getCurrentPosition(
      (p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  });
}

export default function RoadWatchPage() {
  const [pos, setPos] = useState<{ latitude: number; longitude: number } | null>(null);
  const [noGps, setNoGps] = useState(false);
  const [list, setList] = useState<RoadHazard[] | null>(null);
  const [kind, setKind] = useState<RoadHazard['kind'] | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (p: { latitude: number; longitude: number }) => {
    try {
      const res = await safetyService.roadWatchNear(p.latitude, p.longitude);
      setList(((res as { data?: { hazards?: RoadHazard[] } })?.data?.hazards ?? []) as RoadHazard[]);
    } catch (e) {
      setList([]);
      toast.error(extractApiError(e, "Couldn't load Road Watch."));
    }
  }, []);

  useEffect(() => {
    void here().then((p) => {
      if (!p) {
        setNoGps(true);
        setList([]);
        return;
      }
      setPos(p);
      void load(p);
    });
  }, [load]);

  const report = async () => {
    if (!kind) return toast.error('Choose what is on the road.');
    setBusy('report');
    try {
      const p = (await here()) ?? pos;
      if (!p) return toast.error('Turn on your location so travellers know where it is.');
      const res = await safetyService.roadWatchReport({ kind, latitude: p.latitude, longitude: p.longitude, note: note.trim() || undefined });
      const merged = (res as { data?: { merged?: boolean } })?.data?.merged;
      toast.success(merged ? 'Someone reported this already: you confirmed it.' : 'Thank you. Travellers near you will see it.');
      setKind(null);
      setNote('');
      void load(p);
    } catch (e) {
      toast.error(extractApiError(e, "Couldn't send the report."));
    } finally {
      setBusy(null);
    }
  };

  const vote = async (h: RoadHazard, still: boolean) => {
    setBusy(h.id);
    try {
      await safetyService.roadWatchVote(h.id, still);
      toast.success(still ? 'Thanks, travellers will know it is still there.' : 'Thanks. It clears when one more traveller agrees.');
      if (pos) void load(pos);
    } catch (e) {
      toast.error(extractApiError(e, "Couldn't save that."));
    } finally {
      setBusy(null);
    }
  };

  return (
    <AppBrowseLayout maxWidth="680">
      <div className="flex flex-col gap-4">
        <section className={CARD}>
          <h1 className="font-heading text-[20px] font-extrabold text-navy">Road Watch</h1>
          <p className="mt-1 text-[14px] text-muted">What travellers say is on the road near you. Your name is never shown.</p>
        </section>

        <section className={CARD} aria-labelledby="near-h">
          <h2 id="near-h" className="text-[15px] font-extrabold text-navy">On the road near you</h2>
          {noGps ? (
            <p className="mt-2 text-[14px] text-muted">Turn on your location to see what is on the road near you.</p>
          ) : list === null ? (
            <div className="mt-3 h-14 animate-pulse rounded-2xl bg-background" />
          ) : list.length === 0 ? (
            <p className="mt-2 text-[14px] text-muted">Nothing reported near you. Safe journey.</p>
          ) : (
            <ul className="mt-2 flex flex-col divide-y divide-line">
              {list.map((h) => (
                <li key={h.id} className="flex flex-col gap-2 py-3">
                  <p className="text-[14px] text-navy">
                    <span aria-hidden className="mr-1">{icon(h.kind)}</span>
                    <strong>{h.label}</strong>
                    {h.note ? `: ${h.note}` : ''}
                  </p>
                  <p className="text-[12px] text-muted">
                    {h.confirmedBy > 1 ? `Confirmed by ${h.confirmedBy} travellers` : 'Reported by 1 traveller'} · last seen {formatTimeAgo(h.lastConfirmedAt)}
                    {h.area ? ` · ${h.area}` : ''}
                  </p>
                  {h.mine ? (
                    <button type="button" disabled={busy === h.id} onClick={() => void vote(h, false)} className="h-8 self-start rounded-full bg-background px-3 text-[12px] font-bold text-navy disabled:opacity-50">
                      It&apos;s gone now
                    </button>
                  ) : h.myVote !== null ? (
                    <p className="text-[12px] font-bold text-brand-green-dark">You said {h.myVote ? 'still there' : 'gone'}.</p>
                  ) : (
                    <span className="flex gap-2">
                      <button type="button" disabled={busy === h.id} onClick={() => void vote(h, true)} className="h-8 rounded-full bg-navy px-3 text-[12px] font-bold text-white disabled:opacity-50">
                        Still there
                      </button>
                      <button type="button" disabled={busy === h.id} onClick={() => void vote(h, false)} className="h-8 rounded-full bg-background px-3 text-[12px] font-bold text-navy disabled:opacity-50">
                        Gone
                      </button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={CARD} aria-labelledby="report-h">
          <h2 id="report-h" className="text-[15px] font-extrabold text-navy">Report what is on the road here</h2>
          <p className="text-[13px] text-muted">Use it where you are. If it is an emergency, call 112 first.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {HAZARDS.map((h) => (
              <button
                key={h.id}
                type="button"
                aria-pressed={kind === h.id}
                onClick={() => setKind(h.id)}
                className={`flex min-h-10 items-center gap-1.5 rounded-2xl px-3 text-left text-[13px] font-bold ${kind === h.id ? 'bg-navy text-white' : 'bg-background text-navy'}`}
              >
                <span aria-hidden>{h.icon}</span>
                {h.label}
              </button>
            ))}
          </div>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            placeholder="A few words (optional), e.g. both lanes blocked"
            aria-label="A few words"
            className="mt-3 h-10 w-full rounded-xl bg-background px-3 text-[14px] text-navy"
          />
          <button
            type="button"
            disabled={busy === 'report' || !kind}
            onClick={() => void report()}
            className="mt-3 min-h-10 w-full rounded-full bg-primary text-[14px] font-extrabold text-white disabled:opacity-60"
          >
            {busy === 'report' ? 'Sending…' : 'Report it here'}
          </button>
        </section>
      </div>
    </AppBrowseLayout>
  );
}
