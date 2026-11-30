'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { Call112Button } from '@/components/safety/Call112Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FirstAidVisual } from '@/components/firstAid/FirstAidVisual';
import { lessonBySlug, REVIEWED_BY } from '@/lib/firstAid';

const CARD = 'rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]';

export default function FirstAidLessonPage() {
  const { slug } = useParams<{ slug: string }>();
  const lesson = lessonBySlug(String(slug ?? ''));

  if (!lesson) {
    return (
      <AppBrowseLayout maxWidth="680">
        <EmptyState title="Lesson not found" description="It may have moved. All lessons are on the Save a life page." />
      </AppBrowseLayout>
    );
  }

  return (
    <AppBrowseLayout maxWidth="680">
      <div className="flex flex-col gap-4">
        <section className={CARD}>
          <h1 className="font-heading text-[20px] font-extrabold text-navy">{lesson.title}</h1>
          <p className="mt-1 text-[14px] text-muted">{lesson.summary}</p>
          <FirstAidVisual visual={lesson.visual} className="mt-3" />
        </section>

        <section className="rounded-[22px] bg-red-soft p-4">
          <p className="text-[14px] font-bold text-navy">{lesson.call112}</p>
          <Call112Button className="mt-3" />
        </section>

        {lesson.coach ? (
          <Link
            href={`/safety/first-aid/cpr?age=${lesson.coach}`}
            className="flex min-h-[56px] items-center justify-center rounded-full bg-[#B3261E] text-[17px] font-extrabold text-white no-underline"
          >
            Start the CPR coach
          </Link>
        ) : null}

        <section className={CARD}>
          <h2 className="font-heading text-base font-extrabold text-navy">What to do</h2>
          <ol className="mt-2 flex flex-col gap-3">
            {lesson.steps.map((s, i) => (
              <li key={s.title} className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy text-[13px] font-extrabold text-white tabular-nums">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-bold text-navy">{s.title}</p>
                  {s.detail ? <p className="text-[14px] leading-relaxed text-muted">{s.detail}</p> : null}
                  {s.visual && s.visual !== lesson.visual ? <FirstAidVisual visual={s.visual} className="mt-2" /> : null}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className={CARD}>
          <h2 className="font-heading text-base font-extrabold text-navy">Don&apos;t</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {lesson.doNot.map((d) => (
              <li key={d} className="flex gap-2 text-[14px] leading-relaxed text-navy">
                <span aria-hidden className="font-extrabold text-[#B3261E]">✕</span>
                <span>{d}</span>
              </li>
            ))}
          </ul>
        </section>

        <p className="px-2 text-[12px] leading-relaxed text-muted">
          Based on international first-aid guidelines. {REVIEWED_BY ? `Checked by ${REVIEWED_BY}.` : 'Being checked by a Nigerian doctor.'}{' '}
          <Link href="/safety/first-aid" className="font-bold text-brand-green-dark">All lessons</Link>
        </p>
      </div>
    </AppBrowseLayout>
  );
}
