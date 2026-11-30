'use client';

/**
 * "Save a life": first-aid lessons and the CPR coach (owner 2026-11-28/30). Content lives in
 * lib/firstAid.ts and ships with the app, so lessons work offline after the first visit.
 */

import Link from 'next/link';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { Call112Button } from '@/components/safety/Call112Button';
import { FirstAidVisual } from '@/components/firstAid/FirstAidVisual';
import { LESSONS, LESSON_GROUPS, REVIEWED_BY } from '@/lib/firstAid';

const CARD = 'rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]';

export default function FirstAidPage() {
  return (
    <AppBrowseLayout maxWidth="680">
      <div className="flex flex-col gap-4">
        <section className={CARD}>
          <h1 className="font-heading text-[20px] font-extrabold text-navy">Save a life</h1>
          <p className="mt-1 text-[14px] leading-relaxed text-muted">
            Short, clear steps for the first minutes, before help arrives. In an emergency, call 112 first.
          </p>
        </section>

        <Call112Button />

        <Link href="/safety/first-aid/cpr" className={`${CARD} flex items-center gap-4 no-underline`}>
          <div className="w-28 shrink-0">
            <FirstAidVisual visual="cpr-adult" thumb />
          </div>
          <div className="min-w-0">
            <p className="font-heading text-[17px] font-extrabold text-[#B3261E]">CPR coach</p>
            <p className="text-[14px] text-muted">Keeps the beat, counts the pushes, tells you when to breathe.</p>
          </div>
        </Link>

        {LESSON_GROUPS.map((g) => (
          <section key={g} className={CARD}>
            <h2 className="font-heading text-base font-extrabold text-navy">{g}</h2>
            <ul className="mt-1">
              {LESSONS.filter((l) => l.group === g).map((l) => (
                <li key={l.slug} className="border-b border-line/60 last:border-0">
                  <Link href={`/safety/first-aid/${l.slug}`} className="flex items-center gap-3 py-3 no-underline">
                    <div className="w-16 shrink-0">
                      <FirstAidVisual visual={l.visual} thumb />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[15px] font-bold text-navy">{l.title}</p>
                      <p className="text-[13px] leading-snug text-muted">{l.summary}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <p className="px-2 text-[12px] leading-relaxed text-muted">
          Based on international first-aid guidelines (Red Cross / IFRC, American Heart Association, European
          Resuscitation Council). {REVIEWED_BY ? `Checked by ${REVIEWED_BY}.` : 'Being checked by a Nigerian doctor.'} This
          is not a replacement for a first-aid course: the Nigerian Red Cross runs them in every state.
        </p>
      </div>
    </AppBrowseLayout>
  );
}
