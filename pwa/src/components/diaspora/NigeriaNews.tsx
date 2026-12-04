'use client';

/**
 * News from Nigeria as it happens, for people away from home (owner 2026-12-04: "people outside the
 * country should be seeing the news from Nigeria as it is going"). Headlines from Nigerian papers
 * and TV (Punch, Vanguard, Channels, Premium Times, Daily Trust…), newest first, refreshed every few
 * minutes. Stories that name your home state or LGA come first, marked "Your area".
 */

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { newsService } from '@/services/news.service';
import { formatTimeAgo } from '@/utils/timeAgo';
import type { RssArticle } from '@/types/incident';

const CARD = 'rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]';

/** Words to look for: "Lagos", "Eti-Osa"; FCT also matches "Abuja". Skips tiny words. */
function placeWords(places: Array<{ lga?: string; state?: string }>): string[] {
  const out = new Set<string>();
  for (const p of places) {
    for (const raw of [p.state, p.lga]) {
      const w = String(raw ?? '').replace(/\s+state$/i, '').trim();
      if (w.length >= 3) out.add(w.toLowerCase());
      if (/federal capital territory|^fct$/i.test(w)) out.add('abuja');
    }
  }
  return [...out];
}

export function NigeriaNews({ places }: { places: Array<{ lga?: string; state?: string }> }) {
  const [more, setMore] = useState(false);
  const q = useQuery({
    queryKey: ['back-home', 'news'],
    queryFn: () => newsService.getArticles({ region: 'nigeria', limit: 30 }),
    staleTime: 3 * 60_000,
    refetchInterval: 5 * 60_000,
    refetchOnWindowFocus: true,
  });
  const words = useMemo(() => placeWords(places), [places]);
  const items = useMemo(() => {
    const seen = new Set<string>();
    const rows: Array<RssArticle & { mine: boolean }> = [];
    for (const a of q.data ?? []) {
      const key = a.title.trim().toLowerCase().slice(0, 60);
      if (!a.title || seen.has(key)) continue;
      seen.add(key);
      // Headline only: summaries often name Lagos or Abuja in passing.
      const text = a.title.toLowerCase();
      rows.push({ ...a, mine: words.some((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text)) });
    }
    const t = (a: RssArticle) => Date.parse(a.pubDate) || 0;
    // Your area first (newest first), then everything else newest first.
    return rows.sort((a, b) => (a.mine === b.mine ? t(b) - t(a) : a.mine ? -1 : 1));
  }, [q.data, words]);
  const shown = items.slice(0, more ? 20 : 6);

  return (
    <section className={CARD} aria-labelledby="ng-news-h">
      <div className="flex items-center justify-between gap-2">
        <h2 id="ng-news-h" className="font-heading text-[17px] font-extrabold text-navy">
          News from Nigeria
        </h2>
        <span className="flex items-center gap-1.5 text-[12px] font-bold text-brand-green-dark">
          <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-primary" />
          As it happens
        </span>
      </div>
      <p className="mt-1 text-[13px] text-muted">From Nigerian papers and TV. Stories about your places come first.</p>
      {q.isLoading ? (
        <ul className="mt-3 flex flex-col gap-3" aria-hidden>
          {[0, 1, 2].map((i) => (
            <li key={i} className="h-12 animate-pulse rounded-xl bg-background" />
          ))}
        </ul>
      ) : shown.length === 0 ? (
        <p className="mt-3 text-[14px] text-muted">Couldn&apos;t load the news right now. It will try again shortly.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line/60">
          {shown.map((a) => (
            <li key={a.id || a.link}>
              <a href={a.link} target="_blank" rel="noopener noreferrer" className="flex min-h-12 flex-col gap-0.5 py-2.5">
                <span className="text-[15px] font-bold leading-snug text-navy">{a.title}</span>
                <span className="flex items-center gap-2 text-[12px] text-muted">
                  {a.mine ? <span className="rounded-full bg-green-soft px-2 py-0.5 font-bold text-brand-green-dark">Your area</span> : null}
                  {a.sourceName}
                  {a.pubDate ? ` · ${formatTimeAgo(a.pubDate)}` : ''}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {items.length > 6 ? (
        <button type="button" onClick={() => setMore((m) => !m)} className="mt-1 min-h-10 w-full rounded-full bg-background text-[14px] font-bold text-navy">
          {more ? 'Show less' : 'More news'}
        </button>
      ) : null}
    </section>
  );
}
