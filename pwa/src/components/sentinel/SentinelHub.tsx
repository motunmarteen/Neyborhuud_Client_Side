'use client';

/**
 * The Sentinel tab's safety hub, as in the agreed mockup ("🛡️ Sentinel tab: all safety
 * features"): the area's mood and today's summary, "Hold SOS for 3 seconds", your real
 * guardians / circle / trip, the safe-trip button, the three tool groups (Protect, Your
 * network, Tools) and "What Sentinel watches for you". Everything shown is real; when
 * nothing is happening the summary says so.
 */

import { useEffect, useMemo, useState } from 'react';
import { useStarted } from '@/hooks/useStarted';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { safetyService } from '@/services/safety.service';
import { tripService } from '@/services/trip.service';
import { fetchMapPins, type MapPin } from '@/lib/mapPins';
import { extractUserHomeCoords } from '@/lib/mapUserLocation';
import { useSos } from '@/hooks/useSos';
import { SentinelOrb } from '@/components/map/Pins';
import { useTranslation } from '@/lib/i18n';
import { ImOkButton } from '@/components/safety/ImOkButton';
import { imOkDue } from '@/lib/imOk';
import { diasporaService } from '@/services/diaspora.service';

// Text lives in src/locales (sentinel.*): tool.<id> and tool.<id>.sub.
const GROUPS: { id: string; items: { id: string; icon: string; href: string }[] }[] = [
  {
    id: 'protect',
    items: [
      { id: 'trips', icon: '🚗', href: '/safety/trips' },
      { id: 'beforeyougo', icon: '🛣️', href: '/safety/before-you-go' },
      { id: 'roadwatch', icon: '🚧', href: '/safety/road-watch' },
      { id: 'zones', icon: '🗺️', href: '/safety/geofences' },
      { id: 'checkins', icon: '✅', href: '/safety/manage#checkins' },
    ],
  },
  {
    id: 'network',
    items: [
      { id: 'people', icon: '👥', href: '/safety/manage#people' },
      { id: 'alerts', icon: '🔔', href: '/alert' },
      { id: 'watch', icon: '👀', href: '/safety/huud-watch' },
    ],
  },
  {
    id: 'tools',
    items: [
      { id: 'firstaid', icon: '❤️', href: '/safety/first-aid' },
      { id: 'panic', icon: '🔢', href: '/safety/panic-pin' },
      { id: 'practice', icon: '🧪', href: '/safety/practice' },
      { id: 'fakecall', icon: '📞', href: '/safety/fake-call' },
      { id: 'tell', icon: '📣', href: '/safety/tell-neighbours' },
      { id: 'history', icon: '🕘', href: '/safety/trips/history' },
    ],
  },
];

const WATCHES = [
  { id: 'chats', icon: '💬' },
  { id: 'posts', icon: '📰' },
  { id: 'sellers', icon: '🛒' },
  { id: 'zones', icon: '📍' },
  { id: 'trust', icon: '🤝' },
];

const HOLD_MS = 3000;

const greetingKey = (d = new Date()) => (d.getHours() < 12 ? 'sentinel.morning' : d.getHours() < 17 ? 'sentinel.afternoon' : 'sentinel.evening');

const countOf = (res: unknown, key: string) => {
  const d = (res as { data?: Record<string, unknown> })?.data ?? (res as Record<string, unknown>);
  const v = d?.[key];
  return Array.isArray(v) ? v.length : 0;
};

/** Hold the button for 3 seconds to start an SOS (the usual countdown still lets you cancel). */
function SosHoldCard({ guardians }: { guardians: number }) {
  const { t } = useTranslation();
  const sos = useSos();
  const [p, setP] = useState(0);
  const [holding, setHolding] = useState(false);
  const active = sos.phase === 'active' || sos.phase === 'pending';
  // A silent SOS looks like nothing is happening on this screen.
  const shownActive = active && sos.activeSos?.visibilityMode !== 'silent';
  const { triggerSos } = sos;
  // While held: fill the ring; at 3 seconds, start the SOS (its countdown still lets you cancel).
  useEffect(() => {
    if (!holding) {
      setP(0);
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const step = () => {
      const v = Math.min(1, (performance.now() - t0) / HOLD_MS);
      setP(v);
      if (v >= 1) {
        setHolding(false);
        navigator.vibrate?.(200);
        void triggerSos();
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [holding, triggerSos]);
  const start = () => {
    if (!active) setHolding(true);
  };
  const stop = () => setHolding(false);

  return (
    <div className="flex items-center gap-4 rounded-[22px] bg-[#FDECEC] p-4">
      <button
        type="button"
        onPointerDown={start}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !holding) start();
        }}
        onKeyUp={stop}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={shownActive ? t('sentinel.sosOn') : t('sentinel.sosHoldAria')}
        className="relative grid h-20 w-20 shrink-0 touch-none select-none place-items-center rounded-full bg-[#E5484D] text-lg font-black text-white shadow-[0_6px_18px_rgba(229,72,77,0.45)]"
        style={{ background: `conic-gradient(#8E1B1F ${p * 360}deg, #E5484D 0deg)` }}
      >
        <span className="grid h-[68px] w-[68px] place-items-center rounded-full bg-[#E5484D]">SOS</span>
      </button>
      <div className="min-w-0">
        <p className="font-heading text-base font-black text-navy">{shownActive ? t('sentinel.sosOn') : t('sentinel.sosHold')}</p>
        <p className="text-sm text-navy">
          {shownActive ? (
            <Link href="/sos" className="font-bold text-[#B42318] underline">
              {t('sentinel.openSos')}
            </Link>
          ) : guardians > 0 ? (
            t('sentinel.sosGuardians', { count: guardians })
          ) : (
            <>
              {t('sentinel.sosNoGuardians')}{' '}
              <Link href="/safety/manage#people" className="font-bold text-[#B42318] underline">
                {t('sentinel.addGuardian')}
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

/**
 * Family far away asked "Are you okay?" (diaspora mode, 2026-12-03). One tap answers all of them.
 * The notification opens /sentinel?ok=1.
 */
function CheckingOnYouCard({ enabled }: { enabled: boolean }) {
  const { data: askers = [] } = useQuery({
    queryKey: ['sentinel', 'ok-waiting'],
    queryFn: diasporaService.waiting,
    staleTime: 30_000,
    refetchInterval: 60_000,
    enabled,
  });
  if (!askers.length) return null;
  const names = askers.map((a) => a.name);
  const who = names.length === 1 ? names[0] : names.length === 2 ? `${names[0]} and ${names[1]}` : `${names[0]} and ${names.length - 1} others`;
  return (
    <div className="flex flex-col gap-3 rounded-[22px] bg-green-soft p-4" role="status">
      <p className="text-[15px] font-extrabold text-navy">💚 {who} {names.length === 1 ? 'is' : 'are'} checking on you. Let them know you&apos;re okay.</p>
      <ImOkButton size="big" label="I'm okay" />
    </div>
  );
}

/** Shown only when a check-in or trip timer is due within 10 minutes, or was missed (merge 1). */
function ImOkDueCard({
  checkIn,
  trip,
}: {
  checkIn: { nextCheckInDue?: string; missedCheckIns?: number } | null;
  trip: { nextCheckInDue?: string; missedCheckIns?: number; status?: string; rideCheck?: { askedAt?: string } } | null;
}) {
  const started = useStarted();
  const [, tick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), 60_000);
    return () => window.clearInterval(id);
  }, []);
  const missed = (checkIn?.missedCheckIns ?? 0) > 0 || (trip?.missedCheckIns ?? 0) > 0 || trip?.status === 'escalated';
  const asked = !!trip?.rideCheck?.askedAt;
  if (!started || !imOkDue({ checkInDue: checkIn?.nextCheckInDue, tripDue: trip?.nextCheckInDue, missed, asked })) return null;
  const what = checkIn && trip ? 'Your check-in and trip timer' : checkIn ? 'Your check-in' : 'Your trip timer';
  return (
    <div className={`flex flex-col gap-3 rounded-[22px] p-4 ${missed ? 'bg-[#FFF4E5]' : 'bg-green-soft'}`}>
      <p className="text-[15px] font-extrabold text-navy">
        {asked
          ? 'Your ride check is asking: are you OK? No answer and your guardians get a silent SOS.'
          : missed ? `${what}: missed. Your people were told.` : `${what} ${checkIn && trip ? 'are' : 'is'} due soon.`}
      </p>
      <ImOkButton size="big" />
    </div>
  );
}

export function SentinelHub({ user, areaName }: { user: unknown; areaName?: string | null }) {
  const { t } = useTranslation();
  const started = useStarted();
  const firstName = (user as { firstName?: string } | null)?.firstName;
  const home = useMemo(() => (user ? extractUserHomeCoords(user as Parameters<typeof extractUserHomeCoords>[0]) : null), [user]);

  const { data: guardians = 0 } = useQuery({
    queryKey: ['sentinel', 'guardians'],
    queryFn: async () => countOf(await safetyService.getGuardians('accepted'), 'guardians'),
    staleTime: 60_000,
    enabled: !!user,
  });
  const { data: trip = null } = useQuery({
    queryKey: ['sentinel', 'trip'],
    queryFn: async () => {
      const r = await tripService.getActiveTrip();
      return ((r as { data?: { trip?: unknown } })?.data?.trip ?? null) as
        | { _id?: string; status?: string; nextCheckInDue?: string; missedCheckIns?: number; rideCheck?: { askedAt?: string } }
        | null;
    },
    staleTime: 30_000,
    enabled: !!user,
  });
  const { data: checkIn = null } = useQuery({
    queryKey: ['sentinel', 'checkin'],
    queryFn: async () => {
      const r = await safetyService.getActiveWellnessCheckIn();
      return ((r as { data?: { schedule?: unknown } })?.data?.schedule ?? null) as
        | { status?: string; nextCheckInDue?: string; missedCheckIns?: number }
        | null;
    },
    staleTime: 30_000,
    enabled: !!user,
  });
  const { data: pins = [] } = useQuery({
    queryKey: ['sentinel', 'pins', home?.lat?.toFixed(3), home?.lng?.toFixed(3)],
    queryFn: async (): Promise<MapPin[]> => {
      if (!home) return [];
      const d = 0.02;
      return fetchMapPins([home.lng - d, home.lat - d, home.lng + d, home.lat + d], ['safety', 'traffic', 'light_water']);
    },
    staleTime: 2 * 60_000,
    enabled: !!home,
  });

  const safety = pins.filter((p) => p.layer === 'safety');
  const liveSafety = safety.filter((p) => p.live);
  const traffic = pins.filter((p) => p.layer === 'traffic');
  const light = pins.filter((p) => p.layer === 'light_water');
  const mood = liveSafety.length ? 'alert' : safety.length || traffic.length ? 'advisory' : 'calm';
  const moodLine = t(`sentinel.mood.${mood}`);
  const moodColor = { alert: '#E5484D', advisory: '#E8A33D', calm: '#00B82E' }[mood];
  const place = areaName || t('sentinel.yourArea');

  const summary = (() => {
    const bits: string[] = [];
    if (safety.length) bits.push(t('sentinel.sumSafety', { count: safety.length }));
    if (traffic.length) bits.push(t('sentinel.sumTraffic', { road: traffic[0].top.title }));
    if (light.length) bits.push(t('sentinel.sumLight', { count: light.length }));
    return bits.length ? t('sentinel.today', { place, items: bits.join(', ') }) : t('sentinel.quiet', { place });
  })();

  return (
    <div className="flex flex-col gap-3">
      {/* Sentinel: orb, the area's mood, today in one line */}
      <div className="flex flex-col gap-2 rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]">
        <div className="flex items-center gap-3">
          <span className="pointer-events-none shrink-0 scale-75">
            <SentinelOrb mood={mood} />
          </span>
          <div className="min-w-0">
            <p className="font-heading text-base font-black text-navy">Sentinel</p>
            <p className="text-xs font-bold" style={{ color: moodColor }}>
              ● {place}: {moodLine}
            </p>
          </div>
        </div>
        <p className="text-sm text-navy">
          {/* Greeting uses this phone's clock and your name: only once the page has started. */}
          {started ? `${t(greetingKey())}${firstName ? `, ${firstName}` : ''}. ` : ''}
          {summary}
        </p>
      </div>

      <CheckingOnYouCard enabled={!!user} />
      <ImOkDueCard
        checkIn={checkIn?.status === 'active' ? checkIn : null}
        trip={trip?.status === 'active' || trip?.status === 'escalated' ? trip : null}
      />

      <SosHoldCard guardians={guardians} />
      {/* One emergency door (merge 3): SOS is for you; this is for someone else. */}
      <Link
        href="/safety/emergency"
        className="flex min-h-14 items-center gap-3 rounded-[22px] bg-white px-4 py-3 shadow-[0_2px_10px_rgba(29,36,51,0.06)]"
      >
        <span aria-hidden className="text-2xl">🆘</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-extrabold text-[#B42318]">{t('sentinel.someoneElse')}</span>
          <span className="block text-[13px] text-muted">{t('sentinel.someoneElse.sub')}</span>
        </span>
        <span aria-hidden className="text-muted">›</span>
      </Link>

      <div className="flex flex-wrap gap-2">
        <Link href="/safety/manage#people" className="inline-flex h-8 items-center rounded-full bg-white px-3 text-xs font-extrabold text-navy shadow-sm">
          👥 {t('sentinel.people', { count: guardians })}
        </Link>
        <span className={`inline-flex h-8 items-center rounded-full px-3 text-xs font-extrabold ${trip ? 'bg-navy text-white' : 'bg-white text-muted shadow-sm'}`}>
          🚗 {trip ? t('sentinel.tripOn') : t('sentinel.tripOff')}
        </span>
      </div>
      <Link
        href="/safety/trips"
        className="inline-flex min-h-10 items-center justify-center rounded-full bg-primary text-[15px] font-bold text-white"
      >
        {trip ? t('sentinel.seeTrip') : t('sentinel.startTrip')}
      </Link>

      {GROUPS.map((g) => (
        <section key={g.id} aria-label={t(`sentinel.group.${g.id}`)} className="flex flex-col gap-2">
          <p className="px-1 text-[13px] font-bold text-muted">{t(`sentinel.group.${g.id}`)}</p>
          <div className="grid grid-cols-2 gap-2">
            {g.items.map((it) => (
              <Link
                key={it.id}
                href={it.href}
                className="flex min-h-[64px] items-center gap-2.5 rounded-2xl bg-white p-3 shadow-[0_2px_10px_rgba(29,36,51,0.06)] hover:bg-background"
              >
                <span aria-hidden className="text-xl">
                  {it.icon}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm font-bold leading-tight text-navy">{t(`sentinel.tool.${it.id}`)}</span>
                  <span className="text-[11px] font-semibold leading-tight text-muted">{t(`sentinel.tool.${it.id}.sub`)}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}

      <section aria-labelledby="watch-h" className="flex flex-col gap-2">
        <p id="watch-h" className="px-1 text-[13px] font-bold text-muted">
          {t('sentinel.watchesTitle')}
        </p>
        <ul className="divide-y divide-line overflow-hidden rounded-[22px] bg-white shadow-[0_2px_10px_rgba(29,36,51,0.06)]">
          {WATCHES.map((w) => (
            <li key={w.id} className="flex items-center gap-3 px-4 py-3">
              <span aria-hidden className="text-lg">
                {w.icon}
              </span>
              <span className="min-w-0 flex-1 text-sm font-bold text-navy">{t(`sentinel.watch.${w.id}`)}</span>
              <span className="rounded-full bg-green-soft px-2.5 py-0.5 text-[11px] font-black text-brand-green-dark">{t('common.on')}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs font-bold">
          <Link href="/safety/sentinel/settings" className="text-brand-green-dark">
            {t('sentinel.manage')}
          </Link>
          <Link href="/safety/how-it-works" className="text-brand-green-dark">
            {t('sentinel.howItWorks')}
          </Link>
        </div>
      </section>
    </div>
  );
}
