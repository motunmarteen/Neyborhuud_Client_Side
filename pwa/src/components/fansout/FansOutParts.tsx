'use client';

/**
 * Fans-Out building blocks (2026-12-11). Plain props in, no fetching, so the design kit can show
 * them with sample trends and the real pages can show live ones.
 */

import Link from 'next/link';
import { useId } from 'react';
import type { FansCategory, FansPreview, FansStatus, FansTrend } from '@/services/fansout.service';
import { formatTimeAgo } from '@/utils/timeAgo';
import './fansout.css';

export const CATEGORY: Record<FansCategory, { label: string; color: string; tint: string; from: string; to: string }> = {
  safety: { label: 'Safety', color: '#E5484D', tint: '#FDECEC', from: '#ff7a6b', to: '#c81e3a' },
  talk: { label: 'Talk of the area', color: '#0E8A3E', tint: '#E8F7EC', from: '#3ddc6d', to: '#0b7a4b' },
  market: { label: 'Market', color: '#B7791F', tint: '#FFF4E5', from: '#ffcf5a', to: '#e07b16' },
  events: { label: 'Events', color: '#7A4FD8', tint: '#F0EBFF', from: '#b190ff', to: '#5b2fc2' },
  work: { label: 'Work', color: '#3B82C4', tint: '#E6F0FA', from: '#6cb6ff', to: '#1f5fa3' },
  help: { label: 'Help', color: '#0F8F8F', tint: '#E3F6F5', from: '#4fd6c9', to: '#0d7373' },
  notices: { label: 'Notices', color: '#3B82C4', tint: '#E6F0FA', from: '#8cc6ff', to: '#2a6cb0' },
};

export const CATEGORY_ORDER: FansCategory[] = ['safety', 'talk', 'market', 'events', 'work', 'help', 'notices'];

/** "+240% this hour" style growth, only when it means something. */
export function growthLabel(g: number): string | null {
  if (!g || g < 1.3) return null;
  if (g >= 10) return '10× busier';
  return `${g.toFixed(g < 3 ? 1 : 0).replace(/\.0$/, '')}× busier`;
}

export function Sparkline({ data, color, width = 120, height = 36, strokeWidth = 2.5, className = '' }: { data: number[]; color: string; width?: number; height?: number; strokeWidth?: number; className?: string }) {
  const gid = useId().replace(/:/g, '');
  const pts = data.length ? data : [0, 0];
  const max = Math.max(1, ...pts);
  const pad = strokeWidth + 2;
  const step = (width - pad * 2) / Math.max(1, pts.length - 1);
  const xy = pts.map((v, i) => [pad + i * step, height - pad - (v / max) * (height - pad * 2)] as const);
  // Smooth curve through the points.
  let d = `M ${xy[0][0]} ${xy[0][1]}`;
  for (let i = 1; i < xy.length; i++) {
    const [x0, y0] = xy[i - 1];
    const [x1, y1] = xy[i];
    const cx = (x0 + x1) / 2;
    d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
  }
  const area = `${d} L ${xy[xy.length - 1][0]} ${height} L ${xy[0][0]} ${height} Z`;
  const [ex, ey] = xy[xy.length - 1];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden>
      <defs>
        <linearGradient id={`fo-g-${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#fo-g-${gid})`} className="fo-spark-area" />
      <path d={d} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="fo-spark-line" />
      <circle cx={ex} cy={ey} r={strokeWidth + 0.8} fill={color} className="fo-spark-dot" />
    </svg>
  );
}

export function StatusPill({ status, growth, dark = false }: { status: FansStatus; growth: number; dark?: boolean }) {
  const base = 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold';
  if (status === 'hot')
    return (
      <span className={`${base} ${dark ? 'bg-white/15 text-white' : 'bg-[#FFF0E6] text-[#D9480F]'}`}>
        <span className="fo-hot-flame" aria-hidden>🔥</span> Hot
      </span>
    );
  if (status === 'rising')
    return (
      <span className={`${base} ${dark ? 'bg-white/15 text-white' : 'bg-green-soft text-brand-green-dark'}`}>
        <span className="fo-rise-arrow" aria-hidden>↑</span> Rising{growthLabel(growth) ? ` · ${growthLabel(growth)}` : ''}
      </span>
    );
  if (status === 'new')
    return <span className={`${base} fo-new-shine text-white`}>✨ New</span>;
  if (status === 'cooling') return <span className={`${base} ${dark ? 'bg-white/10 text-white/80' : 'bg-background text-muted'}`}>Cooling down</span>;
  return <span className={`${base} ${dark ? 'bg-white/10 text-white/85' : 'bg-background text-navy'}`}>Steady</span>;
}

function Avatar({ p, size = 28 }: { p: FansPreview; size?: number }) {
  return p.author.avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.author.avatarUrl} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover ring-2 ring-white" style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-full bg-green-soft font-extrabold text-brand-green-dark ring-2 ring-white" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {p.author.name.charAt(0).toUpperCase()}
    </span>
  );
}

export function PreviewLine({ p, dark = false }: { p: FansPreview; dark?: boolean }) {
  return (
    <Link href={`/post/${p.id}`} className={`flex items-start gap-2.5 rounded-2xl px-2.5 py-2 transition-colors ${dark ? 'bg-white/10 hover:bg-white/15' : 'bg-background hover:bg-line/60'}`}>
      <Avatar p={p} />
      <span className="min-w-0 flex-1">
        <span className={`block text-[12px] font-bold ${dark ? 'text-white/80' : 'text-muted'}`}>
          {p.author.name} · {formatTimeAgo(p.createdAt)}
        </span>
        <span className={`line-clamp-2 text-[14px] leading-snug ${dark ? 'text-white' : 'text-navy'}`}>{p.text || 'Photo'}</span>
      </span>
    </Link>
  );
}

export function FansHero({
  area,
  updatedAt,
  count,
  areas,
  current,
  onPick,
}: {
  area: string | null;
  updatedAt: string | null;
  count: number;
  areas: { key: string; area: string }[];
  current?: string;
  onPick?: (area: string) => void;
}) {
  return (
    <section className="fo-hero fo-rise px-5 pb-5 pt-5" aria-labelledby="fo-title">
      <div className="fo-ripples" aria-hidden>
        <span />
        <span />
        <span />
        <i />
      </div>
      <div className="relative">
        <p className="flex items-center gap-2 text-[12px] font-bold text-white/80">
          <span className="fo-live-dot" aria-hidden /> Live{updatedAt ? ` · updated ${formatTimeAgo(updatedAt)}` : ''}
        </p>
        <h1 id="fo-title" className="mt-2 font-heading text-[30px] font-extrabold leading-none tracking-tight">
          Fans-Out
        </h1>
        <p className="mt-2 max-w-[19rem] text-[15px] leading-snug text-white/85">
          {area ? (
            <>
              What <strong className="text-white">{area}</strong> is talking about right now
              {count ? ` · ${count} ${count === 1 ? 'trend' : 'trends'}` : ''}
            </>
          ) : (
            'What your area is talking about right now'
          )}
        </p>
        {areas.length > 1 && onPick ? (
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist" aria-label="Your areas">
            {areas.map((a) => {
              const on = (current ?? areas[0]?.key) === a.key;
              return (
                <button
                  key={a.key}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => onPick(a.area)}
                  className={`h-8 shrink-0 rounded-full px-3 text-[13px] font-bold transition-colors ${on ? 'bg-white text-navy' : 'bg-white/12 text-white hover:bg-white/20'}`}
                >
                  📍 {a.area}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function CategoryChips({ present, value, onChange }: { present: FansCategory[]; value: FansCategory | 'all'; onChange: (c: FansCategory | 'all') => void }) {
  if (present.length < 2) return null;
  const chip = (on: boolean) =>
    `inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-[13px] font-bold transition-colors ${on ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:bg-background'}`;
  return (
    <div className="flex gap-2 overflow-x-auto px-0.5 pb-1 [scrollbar-width:none]" role="tablist" aria-label="Show">
      <button type="button" role="tab" aria-selected={value === 'all'} className={chip(value === 'all')} onClick={() => onChange('all')}>
        All
      </button>
      {CATEGORY_ORDER.filter((c) => present.includes(c)).map((c) => (
        <button key={c} type="button" role="tab" aria-selected={value === c} className={chip(value === c)} onClick={() => onChange(c)}>
          {CATEGORY[c].label}
        </button>
      ))}
    </div>
  );
}

/** The number one trend: big, with its picture (or a colour wash) and its two best posts. */
export function FeaturedTrend({ t, moved }: { t: FansTrend; moved?: boolean }) {
  const c = CATEGORY[t.category];
  return (
    <article className={`fo-rise relative overflow-hidden rounded-[26px] text-white shadow-[0_10px_30px_rgba(29,36,51,0.18)] ${moved ? 'fo-moved' : ''}`} style={{ animationDelay: '80ms' }}>
      <div className="absolute inset-0" aria-hidden style={{ background: `linear-gradient(150deg, ${c.from} 0%, ${c.to} 100%)` }} />
      {t.cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={t.cover} alt="" className="fo-cover absolute inset-0 h-full w-full object-cover" />
      ) : (
        <span aria-hidden className="absolute -right-4 -top-6 select-none text-[150px] leading-none opacity-25">
          {t.emoji}
        </span>
      )}
      <div className="absolute inset-0" aria-hidden style={{ background: 'linear-gradient(180deg, rgba(10,14,25,0.05) 0%, rgba(10,14,25,0.55) 55%, rgba(10,14,25,0.85) 100%)' }} />
      <div className="relative flex flex-col gap-3 p-5 pt-24">
        <div className="flex flex-wrap items-center gap-2 text-[12px] font-extrabold">
          <span className="rounded-full bg-white px-2 py-0.5 text-navy">#1 in {t.area}</span>
          <span className="rounded-full bg-white/15 px-2 py-0.5">{c.label}</span>
          <StatusPill status={t.status} growth={t.growth} dark />
        </div>
        <Link href={`/fans-out/${t.id}`} className="block">
          <h2 className="font-heading text-[26px] font-extrabold leading-[1.1]">
            <span aria-hidden>{t.emoji} </span>
            {t.title}
          </h2>
          <div className="mt-2 flex items-end justify-between gap-3">
            <p className="text-[14px] leading-snug text-white/90">{t.why}</p>
            <Sparkline data={t.spark} color="#ffffff" width={110} height={40} className="shrink-0" />
          </div>
        </Link>
        {t.previews.length ? (
          <div className="flex flex-col gap-2">
            {t.previews.map((p) => (
              <PreviewLine key={p.id} p={p} dark />
            ))}
          </div>
        ) : null}
        <Link href={`/fans-out/${t.id}`} className="inline-flex h-10 items-center justify-center rounded-full bg-white text-[14px] font-extrabold text-navy">
          See everything about it →
        </Link>
      </div>
    </article>
  );
}

export function TrendRow({ t, index, moved }: { t: FansTrend; index: number; moved?: boolean }) {
  const c = CATEGORY[t.category];
  return (
    <li className="fo-rise" style={{ animationDelay: `${140 + index * 60}ms` }}>
      <Link
        href={`/fans-out/${t.id}`}
        className={`flex items-center gap-3 rounded-[22px] bg-white p-3.5 shadow-[0_2px_10px_rgba(29,36,51,0.06)] transition-transform active:scale-[0.99] ${moved ? 'fo-moved' : ''}`}
      >
        <span className="w-7 shrink-0 text-center font-heading text-[22px] font-extrabold text-faint">{t.rank}</span>
        <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[22px]" style={{ background: c.tint }}>
          {t.emoji}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[12px] font-extrabold" style={{ color: c.color }}>
            {c.label} <StatusPill status={t.status} growth={t.growth} />
          </span>
          <span className="mt-0.5 block truncate text-[16px] font-extrabold text-navy">{t.title}</span>
          <span className="block truncate text-[13px] text-muted">{t.why}</span>
        </span>
        <Sparkline data={t.spark} color={c.color} width={64} height={30} strokeWidth={2} className="shrink-0" />
      </Link>
    </li>
  );
}

export function FansEmpty({ area }: { area: string | null }) {
  return (
    <section className="fo-rise flex flex-col items-center rounded-[26px] bg-white px-6 py-8 text-center shadow-[0_2px_10px_rgba(29,36,51,0.06)]">
      <div className="fo-radar" aria-hidden />
      <h2 className="mt-4 font-heading text-[20px] font-extrabold text-navy">It&apos;s quiet {area ? `in ${area}` : 'here'} right now</h2>
      <p className="mt-1 max-w-[22rem] text-[14px] text-muted">
        When neybors start posting and replying about the same thing, it shows up here, and your phone tells you if it takes off.
      </p>
      <Link href="/feed?compose=post" className="mt-4 inline-flex h-11 items-center rounded-full bg-primary px-5 text-[14px] font-extrabold text-white">
        Post what&apos;s happening
      </Link>
    </section>
  );
}

export function HowItWorks() {
  const rows = [
    ['📈', 'Ranked by speed', 'Things neybors are posting and replying to fastest, in the last few hours.'],
    ['🔔', 'Comes to you', 'When something takes off near you, your phone tells you. At most 3 a day, none at night.'],
    ['☀️', 'Morning round-up', 'One short note each morning with the top 3 things in your area.'],
    ['🔒', 'Only public posts', 'We count reactions, never show who reacted, and never show where anyone is.'],
  ];
  return (
    <section className="rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]" aria-labelledby="fo-how">
      <h2 id="fo-how" className="text-[15px] font-extrabold text-navy">How Fans-Out works</h2>
      <ul className="mt-2 flex flex-col gap-2.5">
        {rows.map(([icon, title, text]) => (
          <li key={title} className="flex items-start gap-3">
            <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-background text-[18px]">{icon}</span>
            <span>
              <span className="block text-[14px] font-extrabold text-navy">{title}</span>
              <span className="block text-[13px] leading-snug text-muted">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AlertsCard({ onTurnOn, busy }: { onTurnOn: () => void; busy?: boolean }) {
  return (
    <section className="fo-rise flex items-center gap-3 rounded-[22px] border border-[#cdeed7] bg-gradient-to-br from-[#E8F7EC] to-white p-4" aria-labelledby="fo-alerts">
      <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[22px] shadow-sm">🔔</span>
      <span className="min-w-0 flex-1">
        <span id="fo-alerts" className="block text-[15px] font-extrabold text-navy">Get Fans-Out on your phone</span>
        <span className="block text-[13px] leading-snug text-muted">Know when something takes off near you, without opening the app.</span>
      </span>
      <button type="button" disabled={busy} onClick={onTurnOn} className="h-10 shrink-0 rounded-full bg-navy px-4 text-[13px] font-extrabold text-white disabled:opacity-60">
        {busy ? 'Turning on…' : 'Turn on'}
      </button>
    </section>
  );
}
