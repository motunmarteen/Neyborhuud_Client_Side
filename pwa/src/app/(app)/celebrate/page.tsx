'use client';

/**
 * Celebrate (owner 2026-11-28; privacy rule 2026-12-02): your day and your wishes, friends celebrating
 * today (send one short wish each), and your special dates (anniversaries and more). Friends are people
 * you follow who follow you back. Others see the day and month of your birthday, never the year unless
 * you turn on "Show my full date of birth" in Privacy.
 */

import Link from 'next/link';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { extractApiError } from '@/lib/safetyLocation';
import { formatTimeAgo } from '@/utils/timeAgo';
import { celebrateService, type CelebrateToday, type FriendCelebrating, type SpecialDate } from '@/services/celebrate.service';
import { MONTHS, WISH_PRESETS, dayMonth, friendLine, greeting, occasionEmoji } from '@/lib/celebrate';

const CARD = 'rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]';
const FIELD = 'h-10 w-full rounded-xl bg-background px-3 text-[14px] text-navy';

function Avatar({ name, url }: { name: string; url?: string }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
  ) : (
    <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-soft text-[15px] font-extrabold text-brand-green-dark">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function FriendRow({ f, onSent }: { f: FriendCelebrating; onSent: () => void }) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const c = f.celebrating[0];
  const send = async (text: string) => {
    const m = text.trim();
    if (m.length < 2) return toast.error('Write a short message.');
    setBusy(true);
    try {
      await celebrateService.wish(f.id, m, c?.occasion);
      toast.success(`Your wishes went to ${f.name.replace(/\.$/, '')}.`);
      setOpen(false);
      onSent();
    } catch (e) {
      toast.error(extractApiError(e, "Couldn't send your wishes."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex items-center gap-3">
        <Avatar name={f.name} url={f.avatarUrl} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-extrabold text-navy">
            {f.name} <span aria-hidden>{c ? occasionEmoji(c) : ''}</span>
          </p>
          <p className="truncate text-[13px] text-muted">{friendLine(f.celebrating)}</p>
        </div>
        {f.wished ? (
          <span className="text-[13px] font-bold text-brand-green-dark">Wishes sent ✓</span>
        ) : (
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="h-9 shrink-0 rounded-full bg-navy px-3 text-[13px] font-bold text-white">
            Send wishes
          </button>
        )}
      </div>
      {open && !f.wished ? (
        <div className="flex flex-col gap-2 rounded-2xl bg-background p-3">
          <div className="flex flex-wrap gap-2">
            {(WISH_PRESETS[c?.occasion ?? 'birthday'] ?? []).map((p) => (
              <button key={p} type="button" disabled={busy} onClick={() => void send(p)} className="rounded-full bg-white px-3 py-1.5 text-left text-[13px] font-bold text-navy disabled:opacity-50">
                {p}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={140} placeholder="Or write your own" aria-label={`Your message to ${f.name}`} className={`${FIELD} bg-white`} />
            <button type="button" disabled={busy || msg.trim().length < 2} onClick={() => void send(msg)} className="h-10 shrink-0 rounded-full bg-primary px-4 text-[13px] font-extrabold text-white disabled:opacity-50">
              Send
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

function AddSpecialDate({ onAdded }: { onAdded: () => void }) {
  const [label, setLabel] = useState('');
  const [kind, setKind] = useState<SpecialDate['kind']>('anniversary');
  const [month, setMonth] = useState(1);
  const [day, setDay] = useState(1);
  const [year, setYear] = useState('');
  const [share, setShare] = useState(false);
  const [busy, setBusy] = useState(false);
  const days = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];

  const save = async () => {
    if (label.trim().length < 2) return toast.error('Give the date a name, e.g. Wedding anniversary.');
    setBusy(true);
    try {
      await celebrateService.addSpecial({ label: label.trim(), kind, month, day: Math.min(day, days), year: year ? Number(year) : null, share });
      toast.success('Saved. We will celebrate it with you.');
      setLabel('');
      setYear('');
      setShare(false);
      onAdded();
    } catch (e) {
      toast.error(extractApiError(e, "Couldn't save the date."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 flex flex-col gap-2 rounded-2xl bg-background p-3">
      <p className="text-[14px] font-extrabold text-navy">Add a special date</p>
      <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={40} placeholder="e.g. Wedding anniversary" aria-label="Name of the date" className={`${FIELD} bg-white`} />
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Kind of date">
        {([['anniversary', 'Anniversary'], ['birthday', "Someone's birthday"], ['other', 'Other']] as const).map(([k, l]) => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={`h-9 rounded-full px-3 text-[13px] font-bold ${kind === k ? 'bg-navy text-white' : 'bg-white text-navy'}`}>
            {l}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <select value={day} onChange={(e) => setDay(Number(e.target.value))} aria-label="Day" className={`${FIELD} bg-white`}>
          {Array.from({ length: days }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select value={month} onChange={(e) => setMonth(Number(e.target.value))} aria-label="Month" className={`${FIELD} col-span-2 bg-white`}>
          {MONTHS.map((m, i) => (
            <option key={m} value={i + 1}>{m}</option>
          ))}
        </select>
      </div>
      <input value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" placeholder="Year (optional, only you see it)" aria-label="Year (optional)" className={`${FIELD} bg-white`} />
      <label className="flex items-start gap-3 text-[14px] text-navy">
        <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="mt-0.5 h-5 w-5" />
        <span>
          <strong>Let friends know</strong>
          <span className="block text-[12px] text-muted">Friends see the name on the day and can send wishes. Never the year.</span>
        </span>
      </label>
      <button type="button" disabled={busy} onClick={() => void save()} className="min-h-10 rounded-full bg-primary text-[14px] font-extrabold text-white disabled:opacity-60">
        {busy ? 'Saving…' : 'Save date'}
      </button>
    </div>
  );
}

export default function CelebratePage() {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['celebrate', 'page'],
    queryFn: async () => (await celebrateService.today()).data as CelebrateToday,
    staleTime: 60_000,
  });
  const reload = () => {
    void refetch();
    void qc.invalidateQueries({ queryKey: ['celebrate', 'today'] });
  };

  const share = async (s: SpecialDate, v: boolean) => {
    try {
      await celebrateService.shareSpecial(s.id, v);
      reload();
    } catch (e) {
      toast.error(extractApiError(e, "Couldn't save that."));
    }
  };
  const remove = async (s: SpecialDate) => {
    if (!window.confirm(`Remove "${s.label}"?`)) return;
    try {
      await celebrateService.removeSpecial(s.id);
      reload();
    } catch (e) {
      toast.error(extractApiError(e, "Couldn't remove it."));
    }
  };

  return (
    <AppBrowseLayout maxWidth="680">
      <div className="flex flex-col gap-4">
        <section className={CARD}>
          <h1 className="font-heading text-[20px] font-extrabold text-navy">Celebrate</h1>
          <p className="mt-1 text-[14px] text-muted">Birthdays and special days with your friends. Friends are people you follow who follow you back.</p>
        </section>

        {isLoading ? (
          <div className={`${CARD} h-28 animate-pulse`} />
        ) : isError || !data ? (
          <section className={CARD}>
            <p className="text-[14px] text-navy">This did not load.</p>
            <button type="button" onClick={() => void refetch()} className="mt-2 h-9 rounded-full bg-navy px-4 text-[13px] font-bold text-white">
              Try again
            </button>
          </section>
        ) : (
          <>
            {data.celebrating.length ? (
              <section className={`${CARD} bg-gradient-to-br from-[#FFF7E6] to-white`} aria-labelledby="day-h">
                <p className="text-[34px]" aria-hidden>{occasionEmoji(data.celebrating[0])}</p>
                <h2 id="day-h" className="font-heading text-[20px] font-extrabold text-navy">{greeting(data.name, data.celebrating)}</h2>
                <ul className="mt-1 text-[14px] text-muted">
                  {data.celebrating.map((c) => (
                    <li key={c.occasion + c.title}>
                      {c.occasion === 'birthday' ? 'Your birthday' : c.title}
                      {c.years && c.occasion !== 'joined' ? ` · ${c.years} ${c.years === 1 ? 'year' : 'years'}` : ''}
                    </li>
                  ))}
                </ul>
                <h3 className="mt-4 text-[15px] font-extrabold text-navy">Your wishes ({data.wishes.length})</h3>
                {data.wishes.length ? (
                  <ul className="mt-1 flex flex-col divide-y divide-line">
                    {data.wishes.map((w) => (
                      <li key={w.id} className="flex items-start gap-3 py-3">
                        <Avatar name={w.name} url={w.avatarUrl} />
                        <div className="min-w-0">
                          <p className="text-[14px] text-navy">
                            <strong>{w.name}</strong> · <span className="text-[12px] text-muted">{formatTimeAgo(w.at)}</span>
                          </p>
                          <p className="text-[14px] text-navy">{w.message}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-[14px] text-muted">Wishes from friends will show here today.</p>
                )}
              </section>
            ) : null}

            <section className={CARD} aria-labelledby="friends-h">
              <h2 id="friends-h" className="text-[15px] font-extrabold text-navy">Friends celebrating today</h2>
              {data.friends.length ? (
                <ul className="mt-1 flex flex-col divide-y divide-line">
                  {data.friends.map((f) => (
                    <FriendRow key={f.id} f={f} onSent={reload} />
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[14px] text-muted">No friends are celebrating today. We will tell you in the morning when someone is.</p>
              )}
            </section>

            <section className={CARD} aria-labelledby="mine-h">
              <h2 id="mine-h" className="text-[15px] font-extrabold text-navy">Your birthday</h2>
              {data.hasBirthday ? (
                <p className="mt-1 text-[14px] text-muted">
                  {!data.showBirthday
                    ? 'Hidden from others. Friends will not be told it is your birthday.'
                    : data.showBirthYear
                      ? 'Others can see your full date of birth, with the year.'
                      : 'Others see the day and month only, never the year.'}{' '}
                  <Link href="/settings/privacy" className="font-bold text-brand-green-dark">Change</Link>
                </p>
              ) : (
                <p className="mt-1 text-[14px] text-muted">
                  Add your birthday so friends can celebrate with you.{' '}
                  <Link href="/settings/profile" className="font-bold text-brand-green-dark">Add birthday</Link>
                </p>
              )}

              <h2 className="mt-5 text-[15px] font-extrabold text-navy">Your special dates</h2>
              <p className="text-[13px] text-muted">Anniversaries and other days that matter to you. Private unless you choose to let friends know.</p>
              {data.specialDates.length ? (
                <ul className="mt-2 flex flex-col divide-y divide-line">
                  {data.specialDates.map((s) => (
                    <li key={s.id} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-bold text-navy">{s.label}</p>
                        <p className="text-[12px] text-muted">
                          {dayMonth(s.month, s.day)}
                          {s.year ? ` ${s.year}` : ''} · {s.share ? 'Friends are told on the day' : 'Only you'}
                        </p>
                      </div>
                      <label className="flex items-center gap-1.5 text-[12px] font-bold text-navy">
                        <input type="checkbox" checked={s.share} onChange={(e) => void share(s, e.target.checked)} className="h-4 w-4" />
                        Share
                      </label>
                      <button type="button" onClick={() => void remove(s)} className="h-8 rounded-full bg-background px-3 text-[12px] font-bold text-navy" aria-label={`Remove ${s.label}`}>
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {adding ? (
                <AddSpecialDate
                  onAdded={() => {
                    setAdding(false);
                    reload();
                  }}
                />
              ) : data.specialDates.length < 10 ? (
                <button type="button" onClick={() => setAdding(true)} className="mt-3 h-10 rounded-full bg-navy px-4 text-[13px] font-bold text-white">
                  + Add a special date
                </button>
              ) : null}
            </section>
          </>
        )}
      </div>
    </AppBrowseLayout>
  );
}
