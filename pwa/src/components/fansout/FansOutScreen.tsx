'use client';

/** The Fans-Out page body (2026-12-11), from data passed in, so it can be previewed with sample trends. */

import { useEffect, useMemo, useRef, useState } from 'react';
import type { FansCategory, FansOutView } from '@/services/fansout.service';
import { AlertsCard, CategoryChips, FansEmpty, FansHero, FeaturedTrend, HowItWorks, TrendRow } from './FansOutParts';

export function FansOutScreen({
  data,
  loading,
  error,
  onRetry,
  onPickArea,
  showAlertsCard,
  onTurnOnAlerts,
  alertsBusy,
}: {
  data: FansOutView | null;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  onPickArea?: (area: string) => void;
  showAlertsCard?: boolean;
  onTurnOnAlerts?: () => void;
  alertsBusy?: boolean;
}) {
  const [cat, setCat] = useState<FansCategory | 'all'>('all');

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

  const present = useMemo(() => [...new Set((data?.trends ?? []).map((t) => t.category))], [data]);
  const shown = useMemo(() => (data?.trends ?? []).filter((t) => cat === 'all' || t.category === cat), [data, cat]);
  const [first, ...rest] = shown;

  return (
    <div className="flex flex-col gap-4">
      <FansHero
        area={data?.area?.area ?? null}
        updatedAt={data?.updatedAt ?? null}
        count={data?.trends.length ?? 0}
        areas={data?.areas ?? []}
        current={data?.area?.key}
        onPick={onPickArea}
      />

      {showAlertsCard && onTurnOnAlerts ? <AlertsCard onTurnOn={onTurnOnAlerts} busy={alertsBusy} /> : null}

      {loading && !data ? (
        <>
          <div className="h-72 animate-pulse rounded-[26px] bg-white" />
          <div className="h-20 animate-pulse rounded-[22px] bg-white" />
          <div className="h-20 animate-pulse rounded-[22px] bg-white" />
        </>
      ) : error && !data ? (
        <section className="rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]">
          <p className="text-[14px] text-navy">Fans-Out did not load.</p>
          <button type="button" onClick={onRetry} className="mt-2 h-9 rounded-full bg-navy px-4 text-[13px] font-bold text-white">
            Try again
          </button>
        </section>
      ) : !data?.area ? (
        <section className="rounded-[22px] bg-white p-5 text-center shadow-[0_2px_10px_rgba(29,36,51,0.06)]">
          <p className="text-[15px] font-extrabold text-navy">Choose your area to see what is trending there.</p>
          <a href="/pick-community?change=true" className="mt-3 inline-flex h-10 items-center rounded-full bg-primary px-5 text-[14px] font-extrabold text-white">
            Choose my area
          </a>
        </section>
      ) : !data.trends.length ? (
        <FansEmpty area={data.area.area} />
      ) : (
        <>
          <CategoryChips present={present} value={cat} onChange={setCat} />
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

      <HowItWorks />
    </div>
  );
}
