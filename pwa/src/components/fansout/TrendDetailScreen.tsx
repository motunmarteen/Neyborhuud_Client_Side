'use client';

/** One Fans-Out trend (2026-12-11): why it is trending, its last 12 hours, and every post in it. */

import Link from 'next/link';
import { toast } from 'sonner';
import type { FansTrendView } from '@/services/fansout.service';
import { formatTimeAgo } from '@/utils/timeAgo';
import { CARD, CATEGORY, Sparkline, StatusPill, TrendRow, growthLabel } from './FansOutParts';

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-background px-3 py-2.5">
      <p className="font-heading text-[20px] font-extrabold leading-none text-navy">{value}</p>
      <p className="mt-1 text-[12px] font-bold text-muted">{label}</p>
    </div>
  );
}

export function TrendDetailScreen({ data, onShare }: { data: FansTrendView; onShare?: () => void }) {
  const { trend: t, posts, more } = data;
  const c = CATEGORY[t.category];
  const peak = Math.max(1, ...t.spark);

  const share = async () => {
    if (onShare) return onShare();
    const url = typeof window !== 'undefined' ? `${window.location.origin}/fans-out/${t.id}` : `/fans-out/${t.id}`;
    const text = `${t.emoji} ${t.title}: trending in ${t.area} on NeyborHuud`;
    try {
      if (navigator.share) await navigator.share({ title: 'Fans-Out', text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        toast.success('Link copied. Send it to a neybor.');
      }
    } catch {
      /* closed the share sheet */
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Link href="/fans-out" className="inline-flex min-h-9 w-fit items-center gap-1 rounded-full bg-white px-3 text-[13px] font-bold text-navy shadow-[0_2px_6px_rgba(29,36,51,0.12)]">
        ← Fans-Out
      </Link>

      <section className={`${CARD} fo-rise overflow-hidden`} aria-labelledby="fo-trend-title">
        {t.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={t.cover} alt="" className="h-44 w-full object-cover" />
        ) : null}
        <div className="p-4">
          <div className="flex items-start gap-3">
            <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[24px]" style={{ background: c.tint }}>
              {t.emoji}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-extrabold text-muted">#{t.rank} in {t.area}</p>
              <p className="flex flex-wrap items-center gap-1.5 text-[12px] font-extrabold" style={{ color: c.color }}>
                {c.label} <StatusPill status={t.status} growth={t.growth} />
              </p>
              <h1 id="fo-trend-title" className="mt-0.5 font-heading text-[22px] font-extrabold leading-tight text-navy">{t.title}</h1>
            </div>
          </div>
          <p className="mt-2 text-[14px] leading-snug text-muted">{t.why}</p>
          {!t.live ? <p className="mt-2 rounded-xl bg-background px-3 py-2 text-[13px] font-bold text-navy">This has calmed down. Here is what neybors said.</p> : null}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Stat value={String(t.people)} label={t.people === 1 ? 'neybor' : 'neybors'} />
            <Stat value={String(t.posts)} label={t.posts === 1 ? 'post' : 'posts'} />
            <Stat value={growthLabel(t.growth)?.replace(' busier', '') ?? '—'} label="this hour" />
          </div>

          <div className="mt-3 rounded-2xl bg-background p-3">
            <div className="flex items-center justify-between text-[12px] font-bold text-muted">
              <span>Last 12 hours</span>
              <span>Trending since {formatTimeAgo(t.firstSeenAt)}</span>
            </div>
            <Sparkline data={t.spark} color={c.color} width={600} height={80} strokeWidth={3} className="mt-2 h-[80px] w-full" />
            <div className="mt-1 flex justify-between text-[11px] font-bold text-faint" aria-hidden>
              <span>12h ago</span>
              <span>6h ago</span>
              <span>now</span>
            </div>
            <p className="sr-only">Busiest hour had {peak} posts and reactions.</p>
          </div>

          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => void share()} className="min-h-10 flex-1 rounded-full bg-navy text-[14px] font-bold text-white">
              Tell a neybor
            </button>
            <Link href="/feed?compose=post" className="inline-flex min-h-10 flex-1 items-center justify-center rounded-full bg-green-soft text-[14px] font-bold text-brand-green-dark">
              Add your post
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="fo-posts">
        <h2 id="fo-posts" className="mb-2 px-1 text-[13px] font-extrabold text-muted">What neybors are saying</h2>
        <ul className="flex flex-col gap-2.5">
          {posts.map((p, i) => (
            <li key={p.id} className="fo-rise" style={{ animationDelay: `${120 + i * 50}ms` }}>
              <Link href={`/post/${p.id}`} className={`${CARD} block overflow-hidden`}>
                <div className="flex items-start gap-3 p-3.5">
                  {p.author.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.author.avatarUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-soft text-[15px] font-extrabold text-brand-green-dark">
                      {p.author.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] text-muted">
                      <strong className="text-navy">{p.author.name}</strong> · {formatTimeAgo(p.createdAt)}
                    </p>
                    <p className="mt-0.5 line-clamp-4 text-[15px] leading-snug text-navy">{p.text || 'Photo'}</p>
                    <p className="mt-1.5 text-[12px] font-bold text-muted">
                      ♥ {p.likes} · 💬 {p.comments}
                    </p>
                  </div>
                </div>
                {p.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image} alt="" className="max-h-64 w-full object-cover" loading="lazy" />
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {more.length ? (
        <section aria-labelledby="fo-also">
          <h2 id="fo-also" className="mb-2 px-1 text-[13px] font-extrabold text-muted">Also trending in {t.area}</h2>
          <ol className="flex flex-col gap-2.5">
            {more.map((m, i) => (
              <TrendRow key={m.id} t={{ ...m, previews: [] }} index={i} />
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
