'use client';

/** The Fans-Out page body (2026-12-11), from data passed in, so it can be previewed with sample trends. */

import { useEffect, useMemo, useRef, useState } from 'react';
import type { FansCategory, FansOutView } from '@/services/fansout.service';
import { AlertsCard, CARD, FansEmpty, FansHeaderCard, FeaturedTrend, HowItWorks, PlacesNudge, TrendRow } from './FansOutParts';

/** Kinds present in the data, and how many trends of each (for the chip row). */
export function categoriesOf(data: FansOutView | null | undefined) {
  const counts: Partial<Record<FansCategory, number>> = {};
  for (const t of data?.trends ?? []) counts[t.category] = (counts[t.category] ?? 0) + 1;
  return { present: Object.keys(counts) as FansCategory[], counts };
}

export function FansOutScreen({
  data,
  category = 'all',
  loading,
  error,
  onRetry,
  showAlertsCard,
  onTurnOnAlerts,
  alertsBusy,
}: {
  data: FansOutView | null;
  category?: FansCategory | 'all';
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  showAlertsCard?: boolean;
  onTurnOnAlerts?: () => void;
  alertsBusy?: boolean;
}) {
  // Trends that climbed since the last refresh get a quick glow.
  const lastRanks = useRef<Map<string, number>>(new Map());
  const [moved, setMoved] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!data) return;
    const up = new Set<string>();
    for (const t of data.trends) {
      const before = lastRanks.current.get(t.id);
      if (before && t.rank < before) up.add(t.id);
    }
    lastRanks.current = new Map(data.trends.map((t) => [t.id, t.rank]));
    setMoved(up);
  }, [data]);

  const shown = useMemo(() => (data?.trends ?? []).filter((t) => category === 'all' || t.category === category), [data, category]);
  const [first, ...rest] = shown;

  return (
    <div className="flex flex-col gap-4">
      <FansHeaderCard area={data?.area?.area ?? null} updatedAt={data?.updatedAt ?? null} count={data?.trends.length ?? 0} />

      {showAlertsCard && onTurnOnAlerts ? <AlertsCard onTurnOn={onTurnOnAlerts} busy={alertsBusy} /> : null}

      {loading && !data ? (
        <>
          <div className={`${CARD} h-64 animate-pulse`} />
          <div className={`${CARD} h-20 animate-pulse`} />
          <div className={`${CARD} h-20 animate-pulse`} />
        </>
      ) : error && !data ? (
        <section className={`${CARD} p-4`}>
          <p className="text-[14px] text-navy">Fans-Out did not load.</p>
          <button type="button" onClick={onRetry} className="mt-2 min-h-9 rounded-full bg-navy px-4 text-[13px] font-bold text-white">
            Try again
          </button>
        </section>
      ) : !data?.area ? (
        <section className={`${CARD} p-5 text-center`}>
          <p className="text-[15px] font-extrabold text-navy">Choose your area to see what is trending there.</p>
          <a href="/pick-community?change=true" className="mt-3 inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-[14px] font-extrabold text-white">
            Choose my area
          </a>
        </section>
      ) : !data.trends.length ? (
        <FansEmpty area={data.area.area} />
      ) : (
        <>
          {first ? <FeaturedTrend key={`f-${first.id}`} t={first} moved={moved.has(first.id)} /> : null}
          {rest.length ? (
            <section aria-labelledby="fo-more">
              <h2 id="fo-more" className="mb-2 px-1 text-[13px] font-extrabold text-muted">
                Also trending in {data.area.area}
              </h2>
              <ol className="flex flex-col gap-2.5">
                {rest.map((t, i) => (
                  <TrendRow key={t.id} t={t} index={i} moved={moved.has(t.id)} />
                ))}
              </ol>
            </section>
          ) : null}
        </>
      )}

      {data && data.area && (data.savedPlaces ?? 0) === 0 ? <PlacesNudge /> : null}

      <HowItWorks />
    </div>
  );
}
