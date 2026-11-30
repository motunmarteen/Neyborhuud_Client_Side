'use client';

/**
 * "Tell neighbours" (Sentinel merge 4, owner 2026-11-30): one composer instead of the separate community
 * alert and incident report forms.
 * - Happening now: a short-lived alert (expires in 6-24 h) that rings nearby phones and every on-duty
 *   Huud Watch member in your community.
 * - Report it: a lasting record neighbours can confirm and update (a pothole, last night's break-in).
 * Every field of the two old forms is kept. An alert always gets a title (the old form could send none,
 * which the server refuses).
 */

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { nhToast } from '@/lib/toast';
import { getGeolocation } from '@/lib/nativeGeolocation';
import { extractApiError } from '@/lib/safetyLocation';
import { contentService } from '@/services/content.service';
import { incidentService } from '@/services/incident.service';
import type { IncidentCategory, IncidentSeverity } from '@/types/incident';

export type TellMode = 'now' | 'report';
type AlertType = 'crime' | 'danger' | 'missing_person' | 'fire' | 'accident' | 'suspicious_activity';
type AlertSeverity = 'low' | 'medium' | 'critical';

const ALERT_TYPES: { id: AlertType; icon: string; label: string }[] = [
  { id: 'crime', icon: '⚠️', label: 'Crime or attack' },
  { id: 'fire', icon: '🔥', label: 'Fire' },
  { id: 'accident', icon: '🚗', label: 'Crash' },
  { id: 'missing_person', icon: '🧍', label: 'Missing person' },
  { id: 'suspicious_activity', icon: '👀', label: 'Suspicious' },
  { id: 'danger', icon: '🚧', label: 'Other danger' },
];
const ALERT_SEVERITY: { id: AlertSeverity; label: string }[] = [
  { id: 'low', label: 'Heads up' },
  { id: 'medium', label: 'Serious' },
  { id: 'critical', label: 'Life in danger' },
];
const REPORT_TYPES: { id: IncidentCategory; icon: string; label: string }[] = [
  { id: 'crime', icon: '⚠️', label: 'Crime' },
  { id: 'fire', icon: '🔥', label: 'Fire' },
  { id: 'flood', icon: '🌊', label: 'Flood' },
  { id: 'accident', icon: '🚗', label: 'Crash' },
  { id: 'infrastructure', icon: '🕳️', label: 'Road or building' },
  { id: 'utility', icon: '💡', label: 'Light or water' },
  { id: 'public_health', icon: '🩺', label: 'Health' },
  { id: 'environmental', icon: '🗑️', label: 'Waste or pollution' },
  { id: 'suspicious', icon: '👀', label: 'Suspicious' },
  { id: 'missing_person', icon: '🧍', label: 'Missing person' },
  { id: 'other', icon: '❓', label: 'Other' },
];
const REPORT_SEVERITY: { id: IncidentSeverity; label: string }[] = [
  { id: 'low', label: 'Minor' },
  { id: 'medium', label: 'Serious' },
  { id: 'high', label: 'Very serious' },
  { id: 'critical', label: 'Life in danger' },
];

const FIELD = 'h-11 w-full rounded-xl bg-background px-3 text-[14px] text-navy';
const chip = (on: boolean) => `flex min-h-11 items-center gap-1.5 rounded-2xl px-3 text-left text-[13px] font-bold ${on ? 'bg-navy text-white' : 'bg-background text-navy'}`;

function quickGps(): Promise<{ lat: number; lng: number } | null> {
  const geo = getGeolocation();
  if (!geo) return Promise.resolve(null);
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(null), 6500);
    geo.getCurrentPosition(
      (p) => {
        window.clearTimeout(timer);
        resolve({ lat: p.coords.latitude, lng: p.coords.longitude });
      },
      () => {
        window.clearTimeout(timer);
        resolve(null);
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 120_000 },
    );
  });
}

export function TellNeighbours({ initialMode = 'now', onSuccess }: { initialMode?: TellMode; onSuccess?: (mode: TellMode) => void }) {
  const [mode, setMode] = useState<TellMode>(initialMode);
  useEffect(() => setMode(initialMode), [initialMode]);
  const [alertType, setAlertType] = useState<AlertType>('danger');
  const [alertSev, setAlertSev] = useState<AlertSeverity>('medium');
  const [reportType, setReportType] = useState<IncidentCategory>('crime');
  const [reportSev, setReportSev] = useState<IncidentSeverity>('medium');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [lga, setLga] = useState('');
  const [when, setWhen] = useState(() => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16));
  const [anonymous, setAnonymous] = useState(false);
  const [tags, setTags] = useState('');
  const [sending, setSending] = useState(false);

  const now = mode === 'now';
  const { user } = useAuth();
  const u = user as { emailVerified?: boolean; isEmailVerified?: boolean } | null;
  // Lasting reports need a verified email (server rule against fake reports); say so before typing.
  const needsVerify = !now && !!u && !(u.emailVerified || u.isEmailVerified);

  const send = async () => {
    const t = title.trim();
    const b = body.trim();
    if (now && b.length < 10) return toast.error('Say what is happening (at least 10 letters).');
    if (!now && t.length < 5) return toast.error('Give it a short title (at least 5 letters).');
    if (!now && b.length < 20) return toast.error('Describe what happened (at least 20 letters).');
    setSending(true);
    try {
      const gps = await quickGps();
      if (now) {
        const label = ALERT_TYPES.find((x) => x.id === alertType)?.label ?? 'Emergency';
        await contentService.createEmergencyPost({
          title: (t || `${label}${address.trim() ? ` near ${address.trim()}` : ' nearby'}`).slice(0, 200),
          body: b,
          severity: alertSev,
          emergencyType: alertType,
          location: {
            ...(gps ?? {}),
            address: [address.trim(), landmark.trim()].filter(Boolean).join(', ') || undefined,
            lga: lga.trim() || undefined,
          },
        });
        nhToast.thanks({ emoji: '🚨', title: 'Neighbours told', sub: 'Nearby phones and the Huud Watch got it. They can confirm it or say they are nearby.' });
      } else {
        await incidentService.create({
          title: t,
          description: b,
          category: reportType,
          severity: reportSev,
          incidentDate: new Date(when).toISOString(),
          isAnonymous: anonymous,
          location: {
            ...(gps ? { latitude: gps.lat, longitude: gps.lng } : {}),
            address: address.trim() || undefined,
            lga: lga.trim() || undefined,
            landmark: landmark.trim() || undefined,
          },
          tags: tags.split(',').map((x) => x.trim().toLowerCase().slice(0, 30)).filter(Boolean).slice(0, 10),
        });
        nhToast.thanks({ emoji: '📝', title: 'Report saved', sub: 'Neighbours can confirm it and add updates.' });
      }
      setTitle('');
      setBody('');
      setTags('');
      onSuccess?.(mode);
    } catch (err) {
      toast.error(extractApiError(err, "Couldn't send. Try again."));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="What kind" className="grid grid-cols-2 gap-2 rounded-2xl bg-background p-1">
        {(
          [
            ['now', 'Happening now', 'Rings nearby phones'],
            ['report', 'Report it', 'A lasting record'],
          ] as const
        ).map(([id, label, sub]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            onClick={() => setMode(id)}
            className={`flex flex-col items-center rounded-xl px-2 py-2 ${mode === id ? 'bg-white shadow-sm' : ''}`}
          >
            <span className={`text-[15px] font-extrabold ${mode === id ? (id === 'now' ? 'text-[#B3261E]' : 'text-navy') : 'text-muted'}`}>{label}</span>
            <span className="text-[11px] text-muted">{sub}</span>
          </button>
        ))}
      </div>

      <p className="text-[13px] text-muted">
        {now
          ? 'For danger right now. It reaches neighbours nearby and the Huud Watch, then expires in a few hours. Up to 3 an hour. If anyone is hurt, call 112 first.'
          : 'For something neighbours should know about and can confirm: a break-in last night, a broken road, no light on the street.'}
      </p>

      {needsVerify ? (
        <p className="rounded-xl bg-amber-soft px-3 py-2 text-[13px] font-semibold text-navy">
          Verify your email first to save a lasting report. This keeps fake reports out.{' '}
          <Link href="/verify-email" className="font-bold text-brand-green-dark underline">Verify now</Link>
        </p>
      ) : null}

      <div>
        <p className="mb-2 text-[14px] font-bold text-navy">What is it?</p>
        <div className="grid grid-cols-2 gap-2">
          {(now ? ALERT_TYPES : REPORT_TYPES).map((x) => {
            const on = now ? alertType === x.id : reportType === x.id;
            return (
              <button
                key={x.id}
                type="button"
                aria-pressed={on}
                onClick={() => (now ? setAlertType(x.id as AlertType) : setReportType(x.id as IncidentCategory))}
                className={chip(on)}
              >
                <span aria-hidden>{x.icon}</span>
                {x.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-2 text-[14px] font-bold text-navy">How bad?</p>
        <div className="flex flex-wrap gap-2">
          {(now ? ALERT_SEVERITY : REPORT_SEVERITY).map((x) => {
            const on = now ? alertSev === x.id : reportSev === x.id;
            return (
              <button
                key={x.id}
                type="button"
                aria-pressed={on}
                onClick={() => (now ? setAlertSev(x.id as AlertSeverity) : setReportSev(x.id as IncidentSeverity))}
                className={`h-10 rounded-full px-4 text-[13px] font-bold ${on ? (x.id === 'critical' ? 'bg-[#B3261E] text-white' : 'bg-navy text-white') : 'bg-background text-navy'}`}
              >
                {x.label}
              </button>
            );
          })}
        </div>
      </div>

      <label className="flex flex-col gap-1 text-[14px] font-bold text-navy">
        {now ? 'Short title (optional)' : 'Short title'}
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} placeholder={now ? 'We fill one in if you leave it' : 'Break-in on Adeola Street'} className={`${FIELD} font-normal`} />
      </label>
      <label className="flex flex-col gap-1 text-[14px] font-bold text-navy">
        {now ? 'What is happening?' : 'What happened?'}
        <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} rows={4} className="rounded-xl bg-background px-3 py-2 text-[14px] font-normal text-navy" />
        <span className="text-[11px] font-normal text-muted">{body.length}/2000</span>
      </label>

      <div className="grid grid-cols-2 gap-2">
        <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street or area" aria-label="Street or area" className={FIELD} />
        <input value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="Landmark" aria-label="Landmark" className={FIELD} />
        <input value={lga} onChange={(e) => setLga(e.target.value)} placeholder="LGA (optional)" aria-label="LGA" className={`${FIELD} col-span-2`} />
      </div>
      <p className="-mt-2 text-[11px] text-muted">Your phone&apos;s location is added if it is on.</p>

      {!now ? (
        <>
          <label className="flex flex-col gap-1 text-[14px] font-bold text-navy">
            When did it happen?
            <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={`${FIELD} font-normal`} />
          </label>
          <label className="flex items-center gap-3 text-[14px] text-navy">
            <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="h-5 w-5" />
            Hide my name from neighbours
          </label>
          <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags, separated by commas (optional)" aria-label="Tags" className={FIELD} />
        </>
      ) : null}

      <button
        type="button"
        disabled={sending}
        onClick={() => void send()}
        className={`min-h-14 rounded-full text-[17px] font-extrabold text-white disabled:opacity-60 ${now ? 'bg-[#B3261E]' : 'bg-primary'}`}
      >
        {sending ? 'Sending…' : now ? 'Tell neighbours now' : 'Save report'}
      </button>
    </div>
  );
}
