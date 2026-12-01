'use client';

/**
 * "Before you go" (Ride Shield part 5, owner 2026-11-30): your route with live traffic, the time it takes
 * now, slow stretches, what neighbours reported along the way, a leave-by time, and at night a safer route.
 * Live traffic comes from TomTom through a shared daily and monthly budget; when it rests, the time is an
 * estimate and the reports still show.
 */

import Link from 'next/link';
import dynamicImport from 'next/dynamic';
import { useState } from 'react';
import { toast } from 'sonner';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { fetchNominatimSearch, type NominatimSearchResult } from '@/lib/nominatimClient';
import { getGeolocation } from '@/lib/nativeGeolocation';
import { extractApiError } from '@/lib/safetyLocation';
import { shortPlaceName } from '@/lib/placeName';
import { safetyService, type BeforeYouGoResult } from '@/services/safety.service';

const RouteMap = dynamicImport(() => import('@/components/ride/RouteMap'), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-2xl bg-background" />,
});

const CARD = 'rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]';
const FIELD = 'h-11 w-full rounded-xl bg-background px-3 text-[14px] text-navy';

const NO_TRAFFIC: Record<string, string> = {
  resting: 'Live traffic is resting until tomorrow, so this time is an estimate. Reports along the way still show.',
  saving: 'Live traffic is saving for later today, so this time is an estimate.',
  person_limit: "You've used today's 10 live checks. This time is an estimate; reports along the way still show.",
  no_key: "Live traffic isn't switched on yet, so this time is an estimate.",
  error: "Live traffic didn't answer just now, so this time is an estimate. Try again in a minute.",
};

const SLOW_KIND: Record<string, string> = {
  JAM: 'Go-slow',
  ROAD_WORK: 'Road works',
  ROAD_CLOSURE: 'Road closed',
  OTHER: 'Slow traffic',
};

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function here(): Promise<{ latitude: number; longitude: number } | null> {
  const geo = getGeolocation();
  if (!geo) return Promise.resolve(null);
  return new Promise((resolve) => {
    geo.getCurrentPosition(
      (p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 120_000 },
    );
  });
}

export default function BeforeYouGoPage() {
  const [to, setTo] = useState('');
  const [matches, setMatches] = useState<NominatimSearchResult[]>([]);
  const [dest, setDest] = useState<{ latitude: number; longitude: number; name: string } | null>(null);
  const [arriveBy, setArriveBy] = useState('');
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<BeforeYouGoResult | null>(null);

  const search = async () => {
    if (to.trim().length < 3) return;
    const found = await fetchNominatimSearch(to.trim()) /* Nigeria-only already (server); adding ", Nigeria" matched buildings named after it */.catch(() => []);
    setMatches(found.slice(0, 5));
    if (!found.length) toast.error("Couldn't find that place. Try a landmark or area name.");
  };

  const check = async () => {
    let target = dest;
    if (!target) {
      if (to.trim().length < 3) return toast.error('Type where you are going.');
      const found = await fetchNominatimSearch(to.trim()).catch(() => []);
      if (!found.length) return toast.error("Couldn't find that place. Try a landmark or area name.");
      target = { latitude: parseFloat(found[0].lat), longitude: parseFloat(found[0].lon), name: shortPlaceName(found[0]) || found[0].display_name || to };
      setDest(target);
      setMatches(found.length > 1 ? found : []);
    }
    setBusy(true);
    try {
      const from = await here();
      if (!from) {
        toast.error('Turn on your location so we can start the route from where you are.');
        return;
      }
      const r = await safetyService.beforeYouGo({
        from,
        to: { latitude: target.latitude, longitude: target.longitude },
        arriveBy: arriveBy ? new Date(arriveBy).toISOString() : undefined,
      });
      setRes(((r as { data?: BeforeYouGoResult })?.data ?? r) as BeforeYouGoResult);
    } catch (e) {
      toast.error(extractApiError(e, "Couldn't check the route. Try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppBrowseLayout maxWidth="680">
      <div className="flex flex-col gap-4">
        <section className={CARD}>
          <h1 className="font-heading text-[20px] font-extrabold text-navy">Before you go</h1>
          <p className="mt-1 text-[14px] text-muted">Traffic on your way right now, and what neighbours reported along it.</p>

          <div className="mt-3 flex gap-2">
            <input
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setDest(null);
              }}
              onKeyDown={(e) => e.key === 'Enter' && void search()}
              placeholder="Where are you going?"
              aria-label="Where are you going?"
              className={FIELD}
            />
            <button type="button" onClick={() => void search()} className="h-11 shrink-0 rounded-xl bg-navy px-4 text-[14px] font-bold text-white">
              Find
            </button>
          </div>
          {matches.length ? (
            <ul className="mt-2 flex flex-col gap-1">
              {matches.map((m) => (
                <li key={`${m.lat},${m.lon}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setDest({ latitude: parseFloat(m.lat), longitude: parseFloat(m.lon), name: shortPlaceName(m) || m.display_name || to });
                      setMatches([]);
                      setRes(null);
                    }}
                    className="w-full rounded-xl bg-background px-3 py-2 text-left text-[13px] text-navy"
                  >
                    {m.display_name}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {dest ? (
            <p className="mt-2 text-[13px] text-brand-green-dark">
              To: <strong>{dest.name}</strong>
              {matches.length > 1 ? <span className="text-muted"> · not this place? Choose above</span> : null}
            </p>
          ) : null}

          <label className="mt-3 flex flex-col gap-1 text-[14px] font-bold text-navy">
            Must arrive by (optional)
            <input type="datetime-local" value={arriveBy} onChange={(e) => setArriveBy(e.target.value)} className={`${FIELD} font-normal`} />
          </label>

          <button
            type="button"
            disabled={busy || (!dest && to.trim().length < 3)}
            onClick={() => void check()}
            className="mt-4 min-h-10 w-full rounded-full bg-primary text-[14px] font-extrabold text-white disabled:opacity-60"
          >
            {busy ? 'Checking…' : 'Check my route'}
          </button>
        </section>

        {res ? (
          <>
            <section className={CARD} aria-live="polite">
              <p className="font-heading text-[28px] font-extrabold text-navy">
                {res.travelMin} min <span className="text-[16px] font-bold text-muted">· {res.lengthKm} km</span>
              </p>
              <p className={`text-[14px] font-bold ${res.delayMin >= 10 ? 'text-[#B42318]' : 'text-brand-green-dark'}`}>
                {res.source === 'estimate' ? 'Estimate' : res.delayMin > 0 ? `${res.delayMin} min slower than usual because of traffic` : 'Traffic is moving normally'}
              </p>
              {res.leaveBy ? <p className="mt-1 text-[15px] font-extrabold text-navy">Leave by {time(res.leaveBy)}</p> : null}
              {res.noTraffic ? <p className="mt-2 rounded-xl bg-amber-soft px-3 py-2 text-[13px] text-navy">{NO_TRAFFIC[res.noTraffic] ?? NO_TRAFFIC.error}</p> : null}
              {res.points.length > 2 ? (
                <div className="mt-3">
                  <RouteMap points={res.points} slow={res.slow} reports={res.reports} safer={res.saferRoute?.points ?? null} />
                </div>
              ) : null}
            </section>

            {res.saferRoute ? (
              <section className="rounded-[22px] border-2 border-[#1F7A4D] bg-green-soft p-4">
                <p className="text-[15px] font-extrabold text-navy">Safer at night: the dashed route</p>
                <p className="text-[14px] text-navy">
                  It avoids {res.saferRoute.reportsAvoided} recent {res.saferRoute.reportsAvoided === 1 ? 'report' : 'reports'} and takes about {res.saferRoute.travelMin} min.
                </p>
              </section>
            ) : null}

            <section className={CARD}>
              <h2 className="text-[15px] font-extrabold text-navy">On the road</h2>
              {res.slow.length === 0 && res.reports.length === 0 ? (
                <p className="mt-1 text-[14px] text-muted">Nothing reported along your way.</p>
              ) : (
                <ul className="mt-2 flex flex-col divide-y divide-line">
                  {res.slow.map((s, i) => (
                    <li key={`s${i}`} className="py-2 text-[14px] text-navy">
                      <span className="font-bold text-[#B42318]">{SLOW_KIND[s.kind] ?? 'Slow traffic'}</span> about {s.fromKm} km in
                      {s.delayS >= 60 ? `, about ${Math.round(s.delayS / 60)} min` : ''}
                      {s.speedKmh != null ? ` (moving at ${s.speedKmh} km/h)` : ''}
                    </li>
                  ))}
                  {res.reports.map((r) => (
                    <li key={r.id} className="py-2">
                      <Link href={r.url} className="text-[14px] text-navy no-underline">
                        <span className="font-bold">⚠️ {r.title}</span>
                        <span className="block text-[12px] text-muted">
                          About {r.fromKm} km in · {r.source === 'alert' ? 'happening now' : r.source === 'road' ? `Road Watch, confirmed by ${r.confirmedBy ?? 1}` : 'reported'} {new Date(r.createdAt).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <Link href="/safety/trips#start" className="flex min-h-10 items-center justify-center rounded-full bg-navy text-[15px] font-bold text-white no-underline">
              Start a safe trip
            </Link>
          </>
        ) : null}
      </div>
    </AppBrowseLayout>
  );
}
