'use client';

/**
 * Tell neighbours (Sentinel merge 4, owner 2026-11-30): one composer for "Happening now" alerts and lasting
 * reports. ?mode=report opens on "Report it".
 */

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { TellNeighbours } from '@/components/safety/TellNeighbours';

function Composer() {
  const router = useRouter();
  const mode = useSearchParams()?.get('mode') === 'report' ? 'report' : 'now';
  return (
    <TellNeighbours
      initialMode={mode}
      onSuccess={(m) => router.push(m === 'now' ? '/community-emergency' : '/incident-reports')}
    />
  );
}

export default function TellNeighboursPage() {
  return (
    <AppBrowseLayout maxWidth="680">
      <div className="flex flex-col gap-4">
        <section className="rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]">
          <h1 className="font-heading text-[20px] font-extrabold text-navy">Tell neighbours</h1>
          <p className="mt-1 text-[14px] text-muted">
            Is it happening to you? Use{' '}
            <Link href="/sos" className="font-bold text-[#B42318] underline">SOS</Link>. Someone needs help?{' '}
            <Link href="/safety/emergency" className="font-bold text-[#B42318] underline">Get them help</Link>.
          </p>
          <div className="mt-4">
            <Suspense fallback={null}>
              <Composer />
            </Suspense>
          </div>
        </section>
        <div className="flex flex-wrap gap-x-4 gap-y-1 px-2 text-[13px] font-bold">
          <Link href="/community-emergency" className="text-brand-green-dark">Alerts happening now</Link>
          <Link href="/incident-reports" className="text-brand-green-dark">Reports near you</Link>
        </div>
      </div>
    </AppBrowseLayout>
  );
}
