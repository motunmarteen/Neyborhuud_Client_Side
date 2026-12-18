'use client';

/**
 * Silent SOS (Sentinel merge 6, owner 2026-11-30): the two silent ways shown together instead of in
 * separate places. 1) Hold the red SOS button in the middle of the bottom bar for about 1 second. 2) Enter
 * your Panic PIN when someone forces you to unlock. Both alert guardians with nothing on screen.
 */

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { safetyService } from '@/services/safety.service';

export function SilentSosCard({ className = '' }: { className?: string }) {
  const [pinSet, setPinSet] = useState<boolean | null>(null);
  useEffect(() => {
    let off = false;
    void safetyService
      .getPanicPinStatus()
      .then((r) => !off && setPinSet(Boolean(r?.data?.panicPinSet)))
      .catch(() => !off && setPinSet(null));
    return () => {
      off = true;
    };
  }, []);

  return (
    <section className={`rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)] ${className}`} aria-labelledby="silent-h">
      <h2 id="silent-h" className="text-[15px] font-extrabold text-navy">Silent SOS</h2>
      <p className="text-[13px] text-muted">For when you can&apos;t be seen asking for help. Your guardians are alerted; your screen shows nothing.</p>
      <ol className="mt-3 flex flex-col gap-3">
        <li className="flex gap-3">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy text-[13px] font-extrabold text-white">1</span>
          <div>
            <p className="text-[14px] font-bold text-navy">Hold the red SOS button</p>
            <p className="text-[13px] text-muted">Press and hold the red SOS button in the middle of the bottom bar for about 1 second. A white ring fills while you hold. It sends at once, with no countdown.</p>
          </div>
        </li>
        <li className="flex gap-3">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy text-[13px] font-extrabold text-white">2</span>
          <div>
            <p className="text-[14px] font-bold text-navy">Enter your Panic PIN</p>
            <p className="text-[13px] text-muted">
              If someone forces you to open the app, type your Panic PIN. It looks like a normal unlock but alerts your guardians.
            </p>
            <p className="mt-1 text-[13px] font-bold">
              {pinSet === true ? (
                <span className="text-brand-green-dark">Your Panic PIN is set. </span>
              ) : pinSet === false ? (
                <span className="text-[#B42318]">No Panic PIN yet. </span>
              ) : null}
              <Link href="/safety/panic-pin" className="text-brand-green-dark underline">
                {pinSet ? 'Change it' : 'Set it up'}
              </Link>
            </p>
          </div>
        </li>
      </ol>
      <Link href="/safety/practice" className="mt-3 inline-flex min-h-9 items-center rounded-full bg-background px-4 text-[13px] font-bold text-navy no-underline">
        Practice safely (nothing real is sent)
      </Link>
    </section>
  );
}
