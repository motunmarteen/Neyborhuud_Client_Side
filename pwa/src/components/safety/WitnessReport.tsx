'use client';

/**
 * "Someone else needs help" (Sentinel merge 3, owner 2026-11-30). One emergency door: SOS is for you,
 * this is for someone else. Pick what is happening, call 112 at once, open the right first-aid lesson,
 * and (if chosen) tell neighbours with a "Happening now" alert. It records the emergency the same way the
 * old "Report emergency" form did.
 */

import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { Call112Button } from '@/components/safety/Call112Button';
import { useAuth } from '@/hooks/useAuth';
import { getGeolocation } from '@/lib/nativeGeolocation';
import { extractUserHomeCoords } from '@/lib/mapUserLocation';
import { extractApiError } from '@/lib/safetyLocation';
import { lessonBySlug } from '@/lib/firstAid';
import { WITNESS_KINDS, postSeverity, witnessKind, witnessPost, type WitnessKind } from '@/lib/witness';
import { safetyService } from '@/services/safety.service';
import { contentService } from '@/services/content.service';

const CARD = 'rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]';

type Where = { latitude: number; longitude: number; accuracy?: number; fromHome: boolean };

function gps(timeout = 8000): Promise<Where | null> {
  const geo = getGeolocation();
  if (!geo) return Promise.resolve(null);
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(null), timeout + 500);
    geo.getCurrentPosition(
      (p) => {
        window.clearTimeout(timer);
        resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy, fromHome: false });
      },
      () => {
        window.clearTimeout(timer);
        resolve(null);
      },
      { enableHighAccuracy: true, timeout, maximumAge: 60_000 },
    );
  });
}

export function WitnessReport({ onReported }: { onReported?: () => void }) {
  const { user } = useAuth();
  const [kind, setKind] = useState<WitnessKind | null>(null);
  const [tell, setTell] = useState(false);
  const [veryBad, setVeryBad] = useState(false);
  const [note, setNote] = useState('');
  const [place, setPlace] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ told: boolean; fromHome: boolean } | null>(null);

  const choose = (k: WitnessKind) => {
    setKind(k);
    setTell(witnessKind(k).tellByDefault);
    setVeryBad(k === 'fire' || k === 'kidnapping' || k === 'robbery');
    setDone(null);
  };

  const send = async () => {
    if (!kind || sending) return;
    setSending(true);
    try {
      let where = await gps();
      if (!where) {
        const home = user ? extractUserHomeCoords(user as Parameters<typeof extractUserHomeCoords>[0]) : null;
        if (home) where = { latitude: home.lat, longitude: home.lng, fromHome: true };
      }
      if (!where) {
        toast.error('Turn on your location so we know where this is. Call 112 now if it is urgent.');
        return;
      }
      const k = witnessKind(kind);
      const severity = veryBad ? 'critical' : 'high';
      await safetyService.reportEmergency({
        type: k.type,
        severity,
        description: [note.trim(), place.trim() ? `Place: ${place.trim()}` : ''].filter(Boolean).join(' · ') || undefined,
        latitude: where.latitude,
        longitude: where.longitude,
        address: place.trim() || undefined,
        deviceInfo: { userAgent: navigator.userAgent, accuracy: where.accuracy, triggeredAt: new Date().toISOString() },
      });
      let told = false;
      if (tell) {
        try {
          const post = witnessPost(kind, note, place);
          await contentService.createEmergencyPost({
            ...post,
            severity: postSeverity(severity),
            emergencyType: k.postType,
            location: { lat: where.latitude, lng: where.longitude, ...(place.trim() ? { address: place.trim() } : {}) },
          });
          told = true;
        } catch (err) {
          toast.error(extractApiError(err, "Recorded, but neighbours weren't told. Try Tell neighbours again."));
        }
      }
      setDone({ told, fromHome: where.fromHome });
      onReported?.();
    } catch (err) {
      toast.error(extractApiError(err, "Couldn't send. Call 112 now if it is urgent."));
    } finally {
      setSending(false);
    }
  };

  const k = kind ? witnessKind(kind) : null;

  return (
    <div className="flex flex-col gap-4">
      <section className={CARD}>
        <h1 className="font-heading text-[20px] font-extrabold text-navy">Someone else needs help</h1>
        <p className="mt-1 text-[14px] text-muted">
          If it is happening to you, use{' '}
          <Link href="/sos" className="font-bold text-[#B42318] underline">
            SOS
          </Link>{' '}
          instead.
        </p>
        <p className="mt-3 text-[15px] font-bold text-navy">What is happening?</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {WITNESS_KINDS.map((w) => (
            <button
              key={w.id}
              type="button"
              aria-pressed={kind === w.id}
              onClick={() => choose(w.id)}
              className={`flex min-h-14 items-center gap-2 rounded-2xl px-3 text-left text-[14px] font-bold ${kind === w.id ? 'bg-navy text-white' : 'bg-background text-navy'}`}
            >
              <span aria-hidden className="text-xl">
                {w.icon}
              </span>
              {w.label}
            </button>
          ))}
        </div>
      </section>

      {k ? (
        <>
          <section className="rounded-[22px] bg-red-soft p-4">
            <p className="text-[14px] font-bold text-navy">Call 112 first if anyone is in danger. Put the phone on speaker.</p>
            <Call112Button className="mt-3" />
          </section>

          {k.lessons.length ? (
            <section className={CARD}>
              <p className="text-[15px] font-bold text-navy">When you reach them</p>
              <ul className="mt-2 flex flex-col gap-2">
                {k.lessons.map((s) => (
                  <li key={s}>
                    <Link href={`/safety/first-aid/${s}`} className="flex min-h-11 items-center justify-between rounded-xl bg-background px-3 text-[14px] font-bold text-navy no-underline">
                      {lessonBySlug(s)?.title ?? s}
                      <span aria-hidden>›</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {done ? (
            <section className={`${CARD} border-2 border-primary/30`} role="status">
              <p className="text-[16px] font-extrabold text-navy">Recorded.</p>
              <p className="mt-1 text-[14px] text-navy">
                {done.told ? 'Neighbours nearby and the Huud Watch have been told.' : 'Neighbours were not told.'}
                {done.fromHome ? ' We used your home area because your location was off.' : ''}
              </p>
              <p className="mt-1 text-[13px] text-muted">We can&apos;t reach the police or fire service for you yet. Call 112.</p>
              <button type="button" onClick={() => { setKind(null); setDone(null); setNote(''); setPlace(''); }} className="mt-3 h-10 rounded-full bg-background px-4 text-sm font-bold text-navy">
                Report something else
              </button>
            </section>
          ) : (
            <section className={`${CARD} flex flex-col gap-3`}>
              <label className="flex flex-col gap-1 text-[14px] font-bold text-navy">
                Where? (optional)
                <input value={place} onChange={(e) => setPlace(e.target.value)} maxLength={120} placeholder="Street, landmark or bus stop" className="h-11 rounded-xl bg-background px-3 text-[14px] font-normal" />
              </label>
              <label className="flex flex-col gap-1 text-[14px] font-bold text-navy">
                What do you see? (optional)
                <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={800} rows={2} className="rounded-xl bg-background px-3 py-2 text-[14px] font-normal" />
              </label>
              <label className="flex items-center gap-3 text-[14px] text-navy">
                <input type="checkbox" checked={veryBad} onChange={(e) => setVeryBad(e.target.checked)} className="h-5 w-5" />
                Life in danger right now
              </label>
              <label className="flex items-center gap-3 text-[14px] text-navy">
                <input type="checkbox" checked={tell} onChange={(e) => setTell(e.target.checked)} className="h-5 w-5" />
                Tell neighbours now (they get a Happening now alert)
              </label>
              <button
                type="button"
                disabled={sending}
                onClick={() => void send()}
                className="min-h-14 rounded-full bg-[#B3261E] text-[17px] font-extrabold text-white disabled:opacity-60"
              >
                {sending ? 'Sending…' : tell ? 'Send and tell neighbours' : 'Send'}
              </button>
            </section>
          )}
        </>
      ) : null}
    </div>
  );
}
