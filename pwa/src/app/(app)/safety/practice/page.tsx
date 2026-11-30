'use client';

/**
 * Practice (Sentinel merge 6, owner 2026-11-30): every safe rehearsal in one place instead of three
 * screens. The countdown drill and the Panic PIN practice never contact the server; the guardian drill
 * reaches your real guardians but is clearly marked DRILL and can never become a real emergency.
 */

import Link from 'next/link';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { useSosDrill } from '@/components/sentinel/sos/useSosDrill';
import { useSosGuardianDrill } from '@/components/sentinel/sos/useSosGuardianDrill';

const CARD = 'rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]';
const BTN = 'mt-3 inline-flex min-h-11 items-center justify-center rounded-full px-5 text-[14px] font-bold no-underline disabled:opacity-50';

export default function PracticePage() {
  const drill = useSosDrill();
  const gd = useSosGuardianDrill();

  return (
    <AppBrowseLayout maxWidth="680">
      <div className="flex flex-col gap-4">
        <section className={CARD}>
          <h1 className="font-heading text-[20px] font-extrabold text-navy">Practice</h1>
          <p className="mt-1 text-[14px] text-muted">Rehearse before you ever need it. Each one says exactly what it sends.</p>
        </section>

        <section className={CARD} aria-labelledby="p1">
          <h2 id="p1" className="text-[15px] font-extrabold text-navy">SOS countdown</h2>
          <p className="text-[13px] text-muted">Only on this screen. Nothing is sent to anyone.</p>
          {drill.running ? (
            <div className="mt-3 rounded-2xl bg-background p-4 text-center" role="status">
              <p className="text-[13px] font-bold text-navy">Practice: no real alert</p>
              <p className="my-1 font-heading text-[56px] font-extrabold tabular-nums text-[#B3261E]">{drill.seconds}</p>
              <p className="text-[13px] text-muted">In a real SOS, this is your time to cancel a mistake.</p>
              <button type="button" onClick={drill.stop} className={`${BTN} bg-navy text-white`}>
                Stop practice
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => drill.start(5)} className={`${BTN} bg-navy text-white`}>
              Start practice countdown
            </button>
          )}
        </section>

        <section className={CARD} aria-labelledby="p2">
          <h2 id="p2" className="text-[15px] font-extrabold text-navy">Guardian drill</h2>
          <p className="text-[13px] text-muted">
            Sends a clearly marked DRILL to your real guardians, so they practise answering. It never becomes a real emergency
            and never reaches police or hospitals.
          </p>
          <button type="button" onClick={() => void gd.start()} disabled={gd.running} className={`${BTN} bg-[#B3261E] text-white`}>
            {gd.running ? 'Sending drill…' : 'Send a guardian drill'}
          </button>
          {gd.result ? (
            <p className="mt-2 text-[13px] font-bold text-navy" role="status">
              Drill sent to {gd.result.guardiansNotified} {gd.result.guardiansNotified === 1 ? 'guardian' : 'guardians'}. Ask them to tap
              &quot;Acknowledge drill&quot;.{' '}
              <Link href="/sos" className="text-brand-green-dark underline">
                See who answered, and end the drill
              </Link>
            </p>
          ) : null}
          {gd.error ? <p className="mt-2 text-[13px] font-bold text-[#B42318]">{gd.error}</p> : null}
        </section>

        <section className={CARD} aria-labelledby="p3">
          <h2 id="p3" className="text-[15px] font-extrabold text-navy">Panic PIN</h2>
          <p className="text-[13px] text-muted">Type your PIN on the same disguised keypad. This practice screen never sends anything, even with your real PIN.</p>
          <Link href="/safety/panic-pin/practice" className={`${BTN} bg-navy text-white`}>
            Practise your Panic PIN
          </Link>
        </section>

        <section className={CARD} aria-labelledby="p4">
          <h2 id="p4" className="text-[15px] font-extrabold text-navy">CPR</h2>
          <p className="text-[13px] text-muted">Push along with the coach on a pillow or cushion to learn the pace.</p>
          <Link href="/safety/first-aid/cpr" className={`${BTN} bg-navy text-white`}>
            Open the CPR coach
          </Link>
        </section>
      </div>
    </AppBrowseLayout>
  );
}
