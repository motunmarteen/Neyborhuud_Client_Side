'use client';

/**
 * Back home (diaspora mode, owner 2026-12-03: "people outside the country should use it well, follow
 * Nigeria as it happens and stay involved"). For anyone far from home, abroad or in another city:
 *
 *  - The time in Nigeria now.
 *  - Your places back home (home area + up to 10, such as "Mum's house"): is the light on, safety
 *    alerts today, how busy the area is. Alerts for these places reach you as they happen.
 *  - Family: one tap "Are you okay?" to people who chose you as a guardian; you hear when they answer.
 *  - Help from afar: ask neighbours back home, share news.
 *
 * Being abroad is private (owner, same day): nothing here is shown to anyone else.
 */

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { extractApiError } from '@/lib/safetyLocation';
import { formatTimeAgo } from '@/utils/timeAgo';
import { countryName } from '@/lib/nigeriaOutline';
import { useWhereabouts } from '@/hooks/useWhereabouts';
import { useStarted } from '@/hooks/useStarted';
import { NigeriaNews } from '@/components/diaspora/NigeriaNews';
import { diasporaService, type FamilyPerson, type HomePlace, type StateLgas } from '@/services/diaspora.service';

const CARD = 'rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]';
const FIELD = 'h-11 w-full rounded-xl bg-background px-3 text-[15px] text-navy';

function nigeriaNow() {
  const now = new Date();
  const time = new Intl.DateTimeFormat('en-NG', { timeZone: 'Africa/Lagos', hour: 'numeric', minute: '2-digit', hour12: true }).format(now);
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: 'numeric', hour12: false }).format(now));
  const part = hour < 5 ? 'night' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : hour < 21 ? 'evening' : 'night';
  const emoji = part === 'morning' ? '🌅' : part === 'afternoon' ? '☀️' : part === 'evening' ? '🌇' : '🌙';
  return { time: time.toLowerCase(), part, emoji };
}

function NigeriaClock() {
  // The time comes from this phone: only once the page runs here (no hydration mismatch).
  const started = useStarted();
  const [, tick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), 30_000);
    return () => window.clearInterval(id);
  }, []);
  if (!started) return <p className="h-[22px]" aria-hidden />;
  const n = nigeriaNow();
  return (
    <p className="text-[15px] text-navy">
      <span aria-hidden>{n.emoji}</span> It&apos;s <strong>{n.time}</strong> in Nigeria. Good {n.part} back home.
    </p>
  );
}

function PlaceCard({ p, onRemove }: { p: HomePlace; onRemove: (p: HomePlace) => void }) {
  const lightOff = p.light === 'off';
  return (
    <li className="py-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[16px] font-extrabold text-navy">{p.kind === 'home' ? '🏠 ' : '📍 '}{p.label}</p>
          <p className="truncate text-[13px] text-muted">{[p.lga, p.state].filter(Boolean).join(', ')}</p>
        </div>
        {p.kind === 'followed' ? (
          <button type="button" onClick={() => onRemove(p)} className="min-h-9 shrink-0 rounded-full px-3 text-[13px] font-bold text-muted" aria-label={`Stop following ${p.label}`}>
            Remove
          </button>
        ) : null}
      </div>
      <ul className="mt-2 grid grid-cols-3 gap-2 text-center">
        <li className={`rounded-2xl px-2 py-2 ${lightOff ? 'bg-[#F1F2F6]' : 'bg-[#FFF8DC]'}`}>
          <p className="text-[18px]" aria-hidden>{lightOff ? '🕯️' : '💡'}</p>
          <p className="text-[13px] font-extrabold text-navy">{lightOff ? 'No light' : 'Light on'}</p>
          <p className="text-[11px] text-muted">{lightOff && p.lightOffSince ? `since ${formatTimeAgo(p.lightOffSince)}` : 'no reports of it off'}</p>
        </li>
        <li className={`rounded-2xl px-2 py-2 ${p.alertsToday ? 'bg-[#FFECEC]' : 'bg-green-soft'}`}>
          <p className="text-[18px]" aria-hidden>{p.alertsToday ? '⚠️' : '🛡️'}</p>
          <p className={`text-[13px] font-extrabold ${p.alertsToday ? 'text-[#C62828]' : 'text-navy'}`}>
            {p.alertsToday ? `${p.alertsToday} alert${p.alertsToday === 1 ? '' : 's'}` : 'All calm'}
          </p>
          <p className="text-[11px] text-muted">today</p>
        </li>
        <li className="rounded-2xl bg-background px-2 py-2">
          <p className="text-[18px]" aria-hidden>💬</p>
          <p className="text-[13px] font-extrabold text-navy">{p.postsToday}</p>
          <p className="text-[11px] text-muted">posts today</p>
        </li>
      </ul>
      {p.latestAlert ? (
        <Link href={`/feed?post=${p.latestAlert.id}`} className="mt-2 flex items-center gap-2 rounded-2xl bg-[#FFF4F4] px-3 py-2 text-[13px] text-navy">
          <span aria-hidden>🚨</span>
          <span className="min-w-0 flex-1 truncate font-bold">{p.latestAlert.title}</span>
          <span className="shrink-0 text-muted">{formatTimeAgo(p.latestAlert.createdAt)} ›</span>
        </Link>
      ) : null}
    </li>
  );
}

function AddPlace({ onDone, taken }: { onDone: () => void; taken: string[] }) {
  const [label, setLabel] = useState('');
  const [state, setState] = useState('');
  const [lga, setLga] = useState('');
  const [busy, setBusy] = useState(false);
  const { data: states = [] } = useQuery<StateLgas[]>({ queryKey: ['nigeria-lgas'], queryFn: diasporaService.lgas, staleTime: Infinity });
  const lgas = useMemo(() => states.find((s) => s.state === state)?.lgas ?? [], [states, state]);

  const save = async () => {
    const row = lgas.find((l) => l.name === lga);
    if (!row) return toast.error('Choose the state and the LGA.');
    if (taken.includes(lga.toLowerCase())) return toast.error('You already follow that area.');
    setBusy(true);
    try {
      await diasporaService.follow({ lga: row.name, state, label: label.trim() || row.name, lat: row.lat, lng: row.lng });
      toast.success(`Following ${label.trim() || row.name}. Its alerts will reach you.`);
      onDone();
    } catch (e) {
      toast.error(extractApiError(e, "Couldn't follow that place."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 flex flex-col gap-2 rounded-2xl bg-background p-3">
      <label className="flex flex-col gap-1">
        <span className="text-[13px] font-bold text-navy">Name it (only you see this)</span>
        <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={40} placeholder="e.g. Mum's house, Uncle Tunde" className={`${FIELD} bg-white`} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-[13px] font-bold text-navy">State</span>
          <select value={state} onChange={(e) => { setState(e.target.value); setLga(''); }} className={`${FIELD} bg-white`} aria-label="State">
            <option value="">Choose</option>
            {states.map((s) => (
              <option key={s.state} value={s.state}>{s.state}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[13px] font-bold text-navy">LGA</span>
          <select value={lga} onChange={(e) => setLga(e.target.value)} disabled={!state} className={`${FIELD} bg-white disabled:opacity-50`} aria-label="LGA">
            <option value="">Choose</option>
            {lgas.map((l) => (
              <option key={l.name} value={l.name}>{l.name}</option>
            ))}
          </select>
        </label>
      </div>
      <button type="button" onClick={() => void save()} disabled={busy || !lga} className="h-11 rounded-full bg-primary text-[15px] font-extrabold text-white disabled:opacity-50">
        {busy ? 'Saving…' : 'Follow this place'}
      </button>
    </div>
  );
}

function FamilyRow({ f, onAsked }: { f: FamilyPerson; onAsked: () => void }) {
  const [busy, setBusy] = useState(false);
  const waiting = f.askedAt && !f.answeredAt;
  const ask = async () => {
    setBusy(true);
    try {
      await diasporaService.askOk(f.id);
      toast.success(`Asked ${f.name}. You'll hear the moment they answer.`);
      onAsked();
    } catch (e) {
      toast.error(extractApiError(e, "Couldn't send your check."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <li className="flex items-center gap-3 py-3">
      {f.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={f.avatarUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
      ) : (
        <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-green-soft text-[15px] font-extrabold text-brand-green-dark">
          {f.name.replace('@', '').charAt(0).toUpperCase()}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-extrabold text-navy">{f.name}</p>
        <p className="truncate text-[13px] text-muted">
          {f.answeredAt
            ? `Said they're okay ${formatTimeAgo(f.answeredAt)} ✓`
            : waiting
              ? `Asked ${formatTimeAgo(f.askedAt!)}, waiting for an answer`
              : f.relationship && f.relationship !== 'other'
                ? f.relationship.charAt(0).toUpperCase() + f.relationship.slice(1)
                : 'Chose you as a guardian'}
        </p>
      </div>
      <button
        type="button"
        onClick={() => void ask()}
        disabled={busy}
        className="h-9 shrink-0 rounded-full bg-navy px-3 text-[13px] font-bold text-white disabled:opacity-50"
      >
        {busy ? 'Asking…' : 'Are you okay?'}
      </button>
    </li>
  );
}

export default function BackHomePage() {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const where = useWhereabouts();
  const places = useQuery({ queryKey: ['back-home'], queryFn: diasporaService.backHome, staleTime: 60_000, refetchInterval: 120_000 });
  const family = useQuery({ queryKey: ['back-home', 'family'], queryFn: diasporaService.family, staleTime: 30_000, refetchInterval: 60_000 });
  const [saving, setSaving] = useState(false);

  const abroadNow = where.data?.abroad === true;
  const livesAbroad = where.data?.livesAbroad === true;
  const country = countryName(where.data?.countryCode);
  const list = places.data ?? [];
  const followed = list.filter((p) => p.kind === 'followed');

  const toggleAbroad = async () => {
    setSaving(true);
    try {
      await diasporaService.setLivesAbroad(!livesAbroad);
      await qc.invalidateQueries({ queryKey: ['whereabouts'] });
      toast.success(!livesAbroad ? 'Saved. Only you can see this.' : 'Saved.');
    } catch (e) {
      toast.error(extractApiError(e, "Couldn't save that."));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: HomePlace) => {
    try {
      await diasporaService.unfollow(p.lga);
      toast.success(`Stopped following ${p.label}.`);
      void qc.invalidateQueries({ queryKey: ['back-home'] });
    } catch (e) {
      toast.error(extractApiError(e, "Couldn't remove it."));
    }
  };

  return (
    <AppBrowseLayout maxWidth="680">
      <div className="flex flex-col gap-4">
        <section className={`${CARD} bg-gradient-to-br from-[#EAF7EF] to-white`} aria-labelledby="bh-h">
          <h1 id="bh-h" className="font-heading text-[20px] font-extrabold text-navy">Back home</h1>
          <div className="mt-1">
            <NigeriaClock />
          </div>
          <p className="mt-1 text-[14px] text-muted">
            Keep up with home from anywhere: light, safety alerts and news for the places you care about, and a quick check on family.
          </p>
          {abroadNow || livesAbroad ? (
            <p className="mt-2 rounded-2xl bg-white/80 px-3 py-2 text-[13px] text-navy">
              🔒 {abroadNow ? `You're in ${country ?? 'another country'} right now.` : 'You live outside Nigeria.'} Only you can see this. Your posts appear as normal posts in your home area.
            </p>
          ) : null}
          <div className="mt-3 flex min-h-12 items-center justify-between gap-3 rounded-2xl bg-white px-3">
            <span className="text-[14px] font-bold text-navy">I live outside Nigeria</span>
            {/* Same switch as Settings (owner 2026-12-04: "like our toggle"). */}
            <button
              type="button"
              role="switch"
              aria-checked={livesAbroad}
              aria-label="I live outside Nigeria"
              disabled={saving || where.isLoading}
              onClick={() => void toggleAbroad()}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 ${
                livesAbroad ? 'bg-brand-green-dark' : 'bg-[#C9CFD8]'
              }`}
            >
              <span
                aria-hidden
                className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${livesAbroad ? 'translate-x-5' : 'translate-x-0'}`}
              />
            </button>
          </div>
        </section>

        <NigeriaNews places={list} />

        <section className={CARD} aria-labelledby="places-h">
          <div className="flex items-center justify-between gap-2">
            <h2 id="places-h" className="font-heading text-[17px] font-extrabold text-navy">Your places back home</h2>
            {followed.length < 10 ? (
              <button type="button" onClick={() => setAdding((a) => !a)} aria-expanded={adding} className="h-9 shrink-0 rounded-full bg-primary px-3 text-[13px] font-extrabold text-white">
                {adding ? 'Close' : '+ Follow a place'}
              </button>
            ) : null}
          </div>
          <p className="mt-1 text-[13px] text-muted">Safety alerts in these places reach you as they happen, wherever you are.</p>
          {adding ? (
            <AddPlace
              taken={list.map((p) => p.lga.toLowerCase())}
              onDone={() => {
                setAdding(false);
                void qc.invalidateQueries({ queryKey: ['back-home'] });
              }}
            />
          ) : null}
          {places.isLoading ? (
            <div className="mt-3 h-28 animate-pulse rounded-2xl bg-background" />
          ) : places.isError ? (
            <div className="mt-3">
              <p className="text-[14px] text-navy">This did not load.</p>
              <button type="button" onClick={() => void places.refetch()} className="mt-2 h-9 rounded-full bg-navy px-4 text-[13px] font-bold text-white">
                Try again
              </button>
            </div>
          ) : list.length ? (
            <ul className="mt-1 divide-y divide-line">
              {list.map((p) => (
                <PlaceCard key={p.id} p={p} onRemove={remove} />
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[14px] text-navy">Follow a place, such as where your family lives.</p>
          )}
        </section>

        <section className={CARD} aria-labelledby="family-h">
          <h2 id="family-h" className="font-heading text-[17px] font-extrabold text-navy">Family</h2>
          <p className="mt-1 text-[13px] text-muted">
            Check on the people who chose you as a guardian. They get a gentle notification and one tap to say they&apos;re okay.
          </p>
          {family.isLoading ? (
            <div className="mt-3 h-14 animate-pulse rounded-2xl bg-background" />
          ) : family.data?.length ? (
            <ul className="mt-1 divide-y divide-line">
              {family.data.map((f) => (
                <FamilyRow key={f.id} f={f} onAsked={() => void qc.invalidateQueries({ queryKey: ['back-home', 'family'] })} />
              ))}
            </ul>
          ) : (
            <div className="mt-3 rounded-2xl bg-background p-3 text-[14px] text-navy">
              Nobody yet. Ask family back home to add you as a guardian in Sentinel (Safety, then Guardians). Then you can check on them from here.
              <Link href="/safety/manage" className="mt-2 block font-bold text-brand-green-dark">
                Open guardians ›
              </Link>
            </div>
          )}
        </section>

        <section className={CARD} aria-labelledby="afar-h">
          <h2 id="afar-h" className="font-heading text-[17px] font-extrabold text-navy">Help from afar</h2>
          <ul className="mt-2 flex flex-col gap-2">
            <li>
              <Link href="/feed?compose=help_request" className="flex min-h-12 items-center gap-3 rounded-2xl bg-background px-3 text-[15px] font-bold text-navy">
                <span aria-hidden>🙋</span>
                <span className="flex-1">Ask neighbours back home for help</span>
                <span aria-hidden className="text-muted">›</span>
              </Link>
            </li>
            <li>
              <Link href="/feed?compose=post" className="flex min-h-12 items-center gap-3 rounded-2xl bg-background px-3 text-[15px] font-bold text-navy">
                <span aria-hidden>✍️</span>
                <span className="flex-1">Share news with home</span>
                <span aria-hidden className="text-muted">›</span>
              </Link>
            </li>
            <li>
              <Link href="/feed" className="flex min-h-12 items-center gap-3 rounded-2xl bg-background px-3 text-[15px] font-bold text-navy">
                <span aria-hidden>📰</span>
                <span className="flex-1">Read what neighbours are saying</span>
                <span aria-hidden className="text-muted">›</span>
              </Link>
            </li>
          </ul>
        </section>

        {abroadNow ? (
          <section className={`${CARD} bg-background shadow-none`} aria-label="Only in Nigeria">
            <p className="text-[14px] font-bold text-navy">Needs you in Nigeria</p>
            <p className="mt-1 text-[13px] text-muted">
              Some things only work for people on the ground: Ride Shield, light and road reports, Huud Watch, confirming an alert, &quot;I&apos;m nearby&quot;, proving your home and
              vouching for a neighbour. They open again when you&apos;re back.
            </p>
          </section>
        ) : null}
      </div>
    </AppBrowseLayout>
  );
}
