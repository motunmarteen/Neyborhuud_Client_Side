'use client';

/**
 * "Keep tracking me" (Sentinel merge 5, owner 2026-11-30): emergency (kidnapping) tracking now lives inside
 * an active SOS instead of being a separate tool. It starts the same tracking session, linked to the SOS,
 * so guardians open the same watch page. It keeps sending your location until you stop it, even after
 * the SOS itself ends. Safe trips stays separate (that is about arriving, not an emergency).
 */

import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { useLiveTrackingPage } from '@/hooks/useLiveTrackingPage';
import { isSessionLive } from '@/lib/liveTrackingFormat';
import { getLiveTrackingBlockers } from '@/lib/safetyEligibility';
import { extractApiError } from '@/lib/safetyLocation';

type Kind = 'kidnapping' | 'armed_robbery' | 'other_critical';
const KINDS: { id: Kind; label: string }[] = [
  { id: 'kidnapping', label: 'Kidnapping' },
  { id: 'armed_robbery', label: 'Robbery' },
  { id: 'other_critical', label: 'Other danger' },
];

export function KeepTrackingMe({ sosEventId, className = '' }: { sosEventId?: string; className?: string }) {
  const { user, pageLoading, session, tracking, refreshActiveSession, handleStop } = useLiveTrackingPage();
  const [kind, setKind] = useState<Kind>('other_critical');
  const [busy, setBusy] = useState(false);
  const live = isSessionLive(session);
  const blockers = getLiveTrackingBlockers(user);

  const start = async () => {
    setBusy(true);
    try {
      await tracking.startTracking({ emergencyType: kind, sosEventId, intervalSeconds: 30 });
      await refreshActiveSession();
      toast.success('Tracking on. Your guardians can follow you.');
    } catch (err) {
      toast.error(tracking.error || extractApiError(err, "Couldn't start tracking. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    setBusy(true);
    const r = await handleStop();
    setBusy(false);
    if (r.ok) toast.success('Tracking stopped.');
    else toast.error(r.error || "Couldn't stop tracking. Try again.");
  };

  const last = tracking.latestLocation?.timestamp ?? session?.lastPingAt;

  return (
    <section className={`rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)] ${className}`} aria-labelledby="ktm-h">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="ktm-h" className="text-[15px] font-extrabold text-navy">Keep tracking me</h2>
          <p className="text-[13px] leading-snug text-muted">
            {live
              ? `On. Your guardians see where you are${last ? `, last sent ${new Date(last).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}. It keeps going until you stop it.`
              : 'Sends your location to your guardians every 30 seconds until you stop it, even after the SOS ends.'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={live}
          aria-label="Keep tracking me"
          disabled={busy || pageLoading || (!live && blockers.length > 0)}
          onClick={() => void (live ? stop() : start())}
          className={`relative mt-1 h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-50 ${live ? 'bg-[#B3261E]' : 'bg-line'}`}
        >
          <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${live ? 'left-7' : 'left-1'}`} />
        </button>
      </div>

      {!live && blockers.length ? (
        <ul className="mt-2 flex flex-col gap-1">
          {blockers.map((b) => (
            <li key={b.message} className="rounded-xl bg-amber-soft px-3 py-2 text-[12px] font-semibold text-navy">
              {b.message}
            </li>
          ))}
        </ul>
      ) : null}

      {!live ? (
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="What is happening">
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              role="radio"
              aria-checked={kind === k.id}
              onClick={() => setKind(k.id)}
              className={`h-9 rounded-full px-3 text-[13px] font-bold ${kind === k.id ? 'bg-navy text-white' : 'bg-background text-navy'}`}
            >
              {k.label}
            </button>
          ))}
        </div>
      ) : (
        <Link href="/safety/kidnapping-tracking#trail" className="mt-3 inline-flex text-[13px] font-bold text-brand-green-dark">
          See your trail and details
        </Link>
      )}
    </section>
  );
}
