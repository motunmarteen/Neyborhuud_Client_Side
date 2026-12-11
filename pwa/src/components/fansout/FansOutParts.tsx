'use client';

/**
 * Fans-Out building blocks (2026-12-11). Plain props in, no fetching, so the design kit can show
 * them with sample trends and the real pages can show live ones.
 *
 * Follows the app's own design (owner 2026-12-11: "follow the product design"): white cards
 * (22px corners, soft shadow), a plain header card like Celebrate, plain underline tabs
 * (BrowseTabStrip) for your areas, one chip row (FilterChip) for kinds, navy and green buttons,
 * category colours only as small accents. Motion stays small: a live dot, lines that draw
 * themselves, cards that rise in, a glow when a trend climbs; all off in calm mode.
 */

import Link from 'next/link';
import { useId } from 'react';
import type { FansCategory, FansPreview, FansStatus, FansTrend } from '@/services/fansout.service';
import { BrowseTabStrip } from '@/components/layout/BrowseTabStrip';
import { ChipRow, FilterChip } from '@/components/ui/Chip';
import { formatTimeAgo } from '@/utils/timeAgo';
import './fansout.css';

export const CARD = 'rounded-[22px] bg-white shadow-[0_2px_10px_rgba(29,36,51,0.06)]';

export const CATEGORY: Record<FansCategory, { label: string; color: string; tint: string }> = {
  safety: { label: 'Safety', color: '#E5484D', tint: '#FDECEC' },
  talk: { label: 'Talk of the area', color: '#0E8A3E', tint: '#E8F7EC' },
  market: { label: 'Market', color: '#B7791F', tint: '#FFF4E5' },
  events: { label: 'Events', color: '#7A4FD8', tint: '#F0EBFF' },
  work: { label: 'Work', color: '#3B82C4', tint: '#E6F0FA' },
  help: { label: 'Help', color: '#0F8F8F', tint: '#E3F6F5' },
  notices: { label: 'Notices', color: '#3B82C4', tint: '#E6F0FA' },
};

export const CATEGORY_ORDER: FansCategory[] = ['safety', 'talk', 'market', 'events', 'work', 'help', 'notices'];

/** "4× busier", only when it means something. */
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
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden preserveAspectRatio="none">
      <defs>
        <linearGradient id={`fo-g-${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#fo-g-${gid})`} className="fo-spark-area" />
      <path d={d} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="fo-spark-line" vectorEffect="non-scaling-stroke" />
      <circle cx={ex} cy={ey} r={strokeWidth + 0.8} fill={color} className="fo-spark-dot" />
    </svg>
  );
}

export function StatusPill({ status, growth }: { status: FansStatus; growth: number }) {
  const base = 'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold';
  if (status === 'hot')
    return (
      <span className={`${base} bg-amber-soft text-amber-ink`}>
        <span className="fo-hot-flame" aria-hidden>🔥</span> Hot
      </span>
    );
  if (status === 'rising')
    return (
      <span className={`${base} bg-green-soft text-brand-green-dark`}>
        <span className="fo-rise-arrow" aria-hidden>↑</span> Rising{growthLabel(growth) ? ` · ${growthLabel(growth)}` : ''}
      </span>
    );
  if (status === 'new') return <span className={`${base} bg-purple-soft text-purple`}>✨ New</span>;
  if (status === 'cooling') return <span className={`${base} bg-background text-muted`}>Cooling down</span>;
  return <span className={`${base} bg-background text-navy`}>Steady</span>;
}

function Avatar({ p, size = 28 }: { p: FansPreview; size?: number }) {
  return p.author.avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.author.avatarUrl} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-full bg-green-soft font-extrabold text-brand-green-dark" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {p.author.name.charAt(0).toUpperCase()}
    </span>
  );
}

export function PreviewLine({ p }: { p: FansPreview }) {
  return (
    <Link href={`/post/${p.id}`} className="flex items-start gap-2.5 rounded-2xl bg-background px-2.5 py-2 transition-colors hover:bg-[#E9EDF3]">
      <Avatar p={p} />
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-bold text-muted">
          {p.author.name} · {formatTimeAgo(p.createdAt)}
        </span>
        <span className="line-clamp-2 text-[14px] leading-snug text-navy">{p.text || 'Photo'}</span>
      </span>
    </Link>
  );
}

/** The page's header card, like Celebrate's: title, one plain line, and the live dot. */
export function FansHeaderCard({ area, updatedAt, count }: { area: string | null; updatedAt: string | null; count: number }) {
  return (
    <section className={`${CARD} fo-rise p-4`} aria-labelledby="fo-title">
      <div className="flex items-center justify-between gap-3">
        <h1 id="fo-title" className="font-heading text-[20px] font-extrabold text-navy">
          <span aria-hidden>🔥 </span>Fans-Out
        </h1>
        <p className="flex shrink-0 items-center gap-1.5 text-[12px] font-bold text-brand-green-dark">
          <span className="fo-live-dot" aria-hidden /> Live{updatedAt ? ` · ${formatTimeAgo(updatedAt)}` : ''}
        </p>
      </div>
      <p className="mt-1 text-[14px] text-muted">
        {area ? (
          <>
            What <strong className="text-navy">{area}</strong> is talking about right now{count ? ` · ${count} ${count === 1 ? 'trend' : 'trends'}` : ''}
          </>
        ) : (
          'What your area is talking about right now'
        )}
      </p>
    </section>
  );
}

/** Under the top bar: your areas as plain tabs, then one row of kinds. */
export function FansToolbar({
  areas,
  current,
  onPick,
  present,
  counts,
  value,
  onChange,
}: {
  areas: { key: string; area: string; place?: string | null }[];
  current?: string;
  onPick?: (area: string) => void;
  present: FansCategory[];
  counts: Partial<Record<FansCategory, number>>;
  value: FansCategory | 'all';
  onChange: (c: FansCategory | 'all') => void;
}) {
  return (
    <>
      {areas.length > 1 && onPick ? (
        <BrowseTabStrip
          tabs={areas.map((a) => ({ id: a.key, label: a.place ? `${a.area} · ${a.place}` : a.area }))}
          activeId={current ?? areas[0]?.key}
          onChange={(id) => {
            const a = areas.find((x) => x.key === id);
            if (a) onPick(a.area);
          }}
        />
      ) : null}
      {present.length > 1 ? (
        <ChipRow label="Show">
          <FilterChip active={value === 'all'} onClick={() => onChange('all')}>
            All
          </FilterChip>
          {CATEGORY_ORDER.filter((c) => present.includes(c)).map((c) => (
            <FilterChip key={c} active={value === c} onClick={() => onChange(c)} count={counts[c]}>
              {CATEGORY[c].label}
            </FilterChip>
          ))}
        </ChipRow>
      ) : null}
    </>
  );
}

function CategoryLine({ t }: { t: FansTrend }) {
  const c = CATEGORY[t.category];
  return (
    <span className="flex flex-wrap items-center gap-1.5 text-[12px] font-extrabold" style={{ color: c.color }}>
      {c.label} <StatusPill status={t.status} growth={t.growth} />
    </span>
  );
}

/** The number one trend: a bigger white card, with its picture when it has one, and its two best posts. */
export function FeaturedTrend({ t, moved }: { t: FansTrend; moved?: boolean }) {
  const c = CATEGORY[t.category];
  return (
    <article className={`${CARD} fo-rise overflow-hidden ${moved ? 'fo-moved' : ''}`} style={{ animationDelay: '80ms' }}>
      {t.cover ? (
        <Link href={`/fans-out/${t.id}`} className="relative block h-40 overflow-hidden" aria-hidden tabIndex={-1}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={t.cover} alt="" className="fo-cover h-full w-full object-cover" />
          <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-[12px] font-extrabold text-navy shadow-sm">#1 in {t.area}</span>
        </Link>
      ) : null}
      <div className="flex flex-col gap-3 p-4">
        <Link href={`/fans-out/${t.id}`} className="flex items-start gap-3">
          <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[24px]" style={{ background: c.tint }}>
            {t.emoji}
          </span>
          <span className="min-w-0 flex-1">
            {!t.cover ? <span className="mb-0.5 block text-[12px] font-extrabold text-muted">#1 in {t.area}</span> : null}
            <CategoryLine t={t} />
            <span className="mt-0.5 block font-heading text-[20px] font-extrabold leading-tight text-navy">{t.title}</span>
          </span>
        </Link>
        <div className="flex items-end justify-between gap-3">
          <p className="text-[14px] leading-snug text-muted">{t.why}</p>
          <Sparkline data={t.spark} color={c.color} width={96} height={36} className="shrink-0" />
        </div>
        {t.previews.length ? (
          <div className="flex flex-col gap-2">
            {t.previews.map((p) => (
              <PreviewLine key={p.id} p={p} />
            ))}
          </div>
        ) : null}
        <Link href={`/fans-out/${t.id}`} className="inline-flex min-h-10 items-center justify-center rounded-full bg-navy px-4 text-[14px] font-bold text-white">
          See everything about it
        </Link>
      </div>
    </article>
  );
}

export function TrendRow({ t, index, moved }: { t: FansTrend; index: number; moved?: boolean }) {
  const c = CATEGORY[t.category];
  return (
    <li className="fo-rise" style={{ animationDelay: `${140 + index * 60}ms` }}>
      <Link href={`/fans-out/${t.id}`} className={`${CARD} flex items-center gap-3 p-3.5 transition-transform active:scale-[0.99] ${moved ? 'fo-moved' : ''}`}>
        <span className="w-6 shrink-0 text-center font-heading text-[20px] font-extrabold text-faint">{t.rank}</span>
        <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[22px]" style={{ background: c.tint }}>
          {t.emoji}
        </span>
        <span className="min-w-0 flex-1">
          <CategoryLine t={t} />
          <span className="mt-0.5 block truncate text-[15px] font-extrabold text-navy">{t.title}</span>
          <span className="block truncate text-[13px] text-muted">{t.why}</span>
        </span>
        <Sparkline data={t.spark} color={c.color} width={56} height={28} strokeWidth={2} className="shrink-0" />
      </Link>
    </li>
  );
}

export function FansEmpty({ area }: { area: string | null }) {
  return (
    <section className={`${CARD} fo-rise flex flex-col items-center px-6 py-8 text-center`}>
      <div className="fo-radar" aria-hidden />
      <h2 className="mt-4 font-heading text-[18px] font-extrabold text-navy">It&apos;s quiet {area ? `in ${area}` : 'here'} right now</h2>
      <p className="mt-1 max-w-[22rem] text-[14px] text-muted">
        When neybors start posting and replying about the same thing, it shows up here, and your phone tells you if it takes off.
      </p>
      <Link href="/feed?compose=post" className="mt-4 inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-[14px] font-extrabold text-white">
        Post what&apos;s happening
      </Link>
    </section>
  );
}

export function HowItWorks() {
  const rows = [
    ['📈', 'Ranked by speed', 'Things neybors are posting and replying to fastest, in the last few hours.'],
    ['🔔', 'Comes to you', 'When something takes off near your home, work or other saved places, your phone tells you. Everyday news at most 3 times a day.'],
    ['🚨', 'Safety, day and night', 'Robbery, fire, an accident: you are told at once, even at night.'],
    ['☀️', 'Morning round-up', 'One short note each morning with the top 3 things in your area.'],
    ['🔒', 'Only public posts', 'We count reactions, never show who reacted, and never show where anyone is.'],
  ];
  return (
    <section className={`${CARD} p-4`} aria-labelledby="fo-how">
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

/** A plain card with one button: phone alerts are off on this phone. */
export function AlertsCard({ onTurnOn, busy }: { onTurnOn: () => void; busy?: boolean }) {
  return (
    <section className={`${CARD} fo-rise flex items-center gap-3 p-4`} aria-labelledby="fo-alerts">
      <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-soft text-[22px]">🔔</span>
      <span className="min-w-0 flex-1">
        <span id="fo-alerts" className="block text-[15px] font-extrabold text-navy">Get Fans-Out on your phone</span>
        <span className="block text-[13px] leading-snug text-muted">Know when something takes off near you, without opening the app.</span>
      </span>
      <button type="button" disabled={busy} onClick={onTurnOn} className="min-h-10 shrink-0 rounded-full bg-navy px-4 text-[13px] font-bold text-white disabled:opacity-60">
        {busy ? 'Turning on…' : 'Turn on'}
      </button>
    </section>
  );
}

/** For people who saved only their home: add work and other places to hear about them too. */
export function PlacesNudge() {
  return (
    <section className={`${CARD} fo-rise flex items-center gap-3 p-4`} aria-labelledby="fo-places">
      <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-soft text-[22px]">💼</span>
      <span className="min-w-0 flex-1">
        <span id="fo-places" className="block text-[15px] font-extrabold text-navy">Add your work and other places</span>
        <span className="block text-[13px] leading-snug text-muted">Hear what is happening near your work, school or gym too. Only you see your places.</span>
      </span>
      <Link href="/settings/places?add=work" className="inline-flex min-h-10 shrink-0 items-center rounded-full bg-green-soft px-4 text-[13px] font-bold text-brand-green-dark">
        Add
      </Link>
    </section>
  );
}
