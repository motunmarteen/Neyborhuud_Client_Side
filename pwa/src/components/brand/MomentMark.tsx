'use client';

/**
 * Huud Moments (owner 2026-11-28): on special days a small festive mark sits beside the NeyborHuud logo.
 * Tap it for a short card about the day. Your own birthday or special day comes first, for you only.
 * Preview any date with ?moment_day=YYYY-MM-DD (kept for this tab only).
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import apiClient from '@/lib/api-client';
import { AppBottomSheet } from '@/components/ui/AppBottomSheet';
import { celebrateService, type CelebrateToday } from '@/services/celebrate.service';
import { greeting, occasionEmoji } from '@/lib/celebrate';

type Moment = { id: string; kind: 'national' | 'religious' | 'person'; title: string; short: string; emoji: string; art: string; learn: string[] };

function previewDay(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const q = new URLSearchParams(window.location.search).get('moment_day');
    if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) sessionStorage.setItem('nh_moment_day', q);
    return sessionStorage.getItem('nh_moment_day');
  } catch {
    return null;
  }
}

/** Green-white-green for national days; the day's picture otherwise. */
function Art({ m }: { m: Moment }) {
  if (m.art === 'flag') {
    return (
      <span aria-hidden className="flex h-4 w-6 overflow-hidden rounded-[3px] ring-1 ring-black/10">
        <span className="flex-1 bg-[#008751]" />
        <span className="flex-1 bg-white" />
        <span className="flex-1 bg-[#008751]" />
      </span>
    );
  }
  return <span aria-hidden className="text-[17px] leading-none">{m.emoji}</span>;
}

export function MomentMark() {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  useEffect(() => setDay(previewDay()), []);
  const { user } = useAuth();

  const { data: moment } = useQuery({
    queryKey: ['moments', 'today', day],
    queryFn: async () => {
      const res = await apiClient.get<{ moment: Moment | null }>(`/moments/today${day ? `?day=${day}` : ''}`);
      return ((res as { data?: { moment?: Moment | null } })?.data?.moment ?? null) as Moment | null;
    },
    staleTime: 30 * 60_000,
    retry: false,
  });
  // Your own day (from the birthday check the app already makes) comes before the national moment.
  // Same query as CelebrationLayer, so it is fetched once.
  const { data: mine } = useQuery({
    queryKey: ['celebrate', 'today', user?.id],
    queryFn: async () => (await celebrateService.today()).data as CelebrateToday,
    enabled: !!user?.id,
    staleTime: 30 * 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  });
  const own = mine?.celebrating?.length ? mine : null;

  if (!own && !moment) return null;
  const label = own ? greeting(own.name, own.celebrating) : moment!.title;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Today: ${label}`}
        className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#F3FAF6] px-2 ring-1 ring-[#CFEBDC]"
        data-moment={own ? 'own' : moment!.id}
      >
        {own ? <span aria-hidden className="text-[17px] leading-none">{occasionEmoji(own.celebrating[0])}</span> : <Art m={moment!} />}
      </button>
      <AppBottomSheet open={open} onClose={() => setOpen(false)} ariaLabel={label} panelClassName="max-w-md">
        <div className="px-5 pb-6">
          {own ? (
            <>
              <p className="text-[40px]" aria-hidden>{occasionEmoji(own.celebrating[0])}</p>
              <h2 className="font-heading text-[20px] font-extrabold text-navy">{label}</h2>
              <p className="mt-1 text-[14px] text-muted">Today is your day. Your friends can send you wishes.</p>
              <Link href="/celebrate" onClick={() => setOpen(false)} className="mt-4 inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-[14px] font-extrabold text-white">
                See your wishes
              </Link>
              {moment ? <p className="mt-4 text-[13px] text-muted">Also today: {moment.title}</p> : null}
            </>
          ) : (
            <>
              {moment!.art === 'flag' ? (
                // Drawn, not the flag emoji: some phones show that as the letters "NG".
                <span aria-hidden className="mb-2 flex h-10 w-16 overflow-hidden rounded-md ring-1 ring-black/10">
                  <span className="flex-1 bg-[#008751]" />
                  <span className="flex-1 bg-white" />
                  <span className="flex-1 bg-[#008751]" />
                </span>
              ) : (
                <span className="text-[40px]" aria-hidden>{moment!.emoji}</span>
              )}
              <h2 className="font-heading text-[20px] font-extrabold text-navy">{moment!.title}</h2>
              <p className="mt-1 text-[14px] font-bold text-navy">{moment!.short}</p>
              <ul className="mt-3 flex flex-col gap-2">
                {moment!.learn.map((l) => (
                  <li key={l} className="text-[14px] leading-relaxed text-muted">{l}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </AppBottomSheet>
    </>
  );
}
