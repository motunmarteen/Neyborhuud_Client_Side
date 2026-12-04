'use client';

/**
 * Slim "Back home" link at the top of the Feed, only for the person themself when they are abroad
 * or live abroad (diaspora mode, 2026-12-03). Shows the time in Nigeria, the home light and the newest
 * Nigerian headline at a glance.
 */

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useWhereabouts } from '@/hooks/useWhereabouts';
import { useStarted } from '@/hooks/useStarted';
import { diasporaService } from '@/services/diaspora.service';
import { usePulseNews } from '@/hooks/usePulseNews';

export function BackHomeStrip() {
  const started = useStarted();
  const where = useWhereabouts();
  const show = where.data?.abroad === true || where.data?.livesAbroad === true;
  const { data: places = [] } = useQuery({ queryKey: ['back-home'], queryFn: diasporaService.backHome, staleTime: 60_000, enabled: show });
  const news = usePulseNews();
  if (!show || !started) return null;
  const home = places.find((p) => p.kind === 'home') ?? places[0];
  const time = new Intl.DateTimeFormat('en-NG', { timeZone: 'Africa/Lagos', hour: 'numeric', minute: '2-digit', hour12: true })
    .format(new Date())
    .toLowerCase();
  const alerts = places.reduce((n, p) => n + p.alertsToday, 0);
  return (
    <Link
      href="/back-home"
      className="mx-3 flex min-h-12 items-center gap-3 rounded-[22px] bg-white px-4 py-2 shadow-[0_2px_10px_rgba(29,36,51,0.06)] sm:mx-0"
    >
      <span aria-hidden className="text-xl">🏠</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-extrabold text-navy">Back home · {time} in Nigeria</span>
        <span className="block truncate text-[12px] text-muted">
          {home ? `${home.light === 'off' ? 'No light' : 'Light on'} in ${home.lga}` : 'Follow the places you care about'}
          {alerts ? ` · ${alerts} alert${alerts === 1 ? '' : 's'} today` : ' · All calm today'}
        </span>
        {news[0]?.title ? <span className="block truncate text-[12px] font-semibold text-navy">📰 {news[0].title}</span> : null}
      </span>
      <span aria-hidden className="text-muted">›</span>
    </Link>
  );
}
