'use client';

/**
 * Fans-Out on the home map card (2026-12-11): one line, the top three trends taking turns.
 * Shows nothing when nothing is trending (the card stays short and only shows real things).
 */

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fansOutService, type FansTrend } from '@/services/fansout.service';
import { CATEGORY } from './FansOutParts';
import './fansout.css';

export function FansOutTickerView({ trends, area }: { trends: FansTrend[]; area?: string | null }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (trends.length < 2) return;
    const id = setInterval(() => setI((n) => (n + 1) % trends.length), 4500);
    return () => clearInterval(id);
  }, [trends.length]);
  if (!trends.length) return null;
  const t = trends[i % trends.length];
  const c = CATEGORY[t.category];
  return (
    <Link
      href="/fans-out"
      aria-label={`Fans-Out: trending in ${area ?? 'your area'}: ${trends.map((x) => x.title).join(', ')}`}
      // Same shape as the Ask Huud row above it on the map card.
      className="flex min-h-10 items-center gap-2.5 overflow-hidden rounded-full bg-background px-2 text-[15px] transition-colors hover:bg-[#E9EDF3]"
    >
      <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[16px]" style={{ background: c.tint }}>
        {t.emoji}
      </span>
      <span key={t.id} className="fo-tick-in flex min-w-0 flex-1 items-center gap-1.5" aria-hidden>
        <span className="shrink-0 text-[12px] font-extrabold text-brand-green-dark">Trending</span>
        <span className="truncate font-bold text-navy">{t.title}</span>
        <span className="shrink-0 text-[12px] font-semibold text-muted">· {t.people} {t.people === 1 ? 'neybor' : 'neybors'}</span>
      </span>
      <span className="fo-live-dot mr-2 shrink-0" aria-hidden />
    </Link>
  );
}

export function FansOutTicker() {
  const { data } = useQuery({
    queryKey: ['fans-out', 'top'],
    queryFn: () => fansOutService.top(),
    staleTime: 60_000,
    refetchInterval: 120_000,
    retry: false,
  });
  return <FansOutTickerView trends={data?.trends ?? []} area={data?.area?.area} />;
}
