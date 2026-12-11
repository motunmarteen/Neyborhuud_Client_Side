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
      className="flex min-h-11 items-center gap-2.5 overflow-hidden rounded-2xl bg-[#16203a] px-2.5 text-white shadow-[0_4px_14px_rgba(22,32,58,0.25)]"
    >
      <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-2 py-1 text-[11px] font-extrabold">
        <span className="fo-live-dot" aria-hidden /> Fans-Out
      </span>
      <span key={t.id} className="fo-tick-in flex min-w-0 flex-1 items-center gap-1.5" aria-hidden>
        <span>{t.emoji}</span>
        <span className="truncate text-[14px] font-extrabold">{t.title}</span>
        <span className="shrink-0 text-[12px] font-bold" style={{ color: c.from }}>
          {t.people} {t.people === 1 ? 'neybor' : 'neybors'}
        </span>
      </span>
      <span aria-hidden className="shrink-0 text-[16px] text-white/70">›</span>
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
