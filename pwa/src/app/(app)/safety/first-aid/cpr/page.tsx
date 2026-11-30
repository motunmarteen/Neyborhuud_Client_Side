'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { CprCoach } from '@/components/firstAid/CprCoach';
import type { CoachAge } from '@/lib/firstAid';

function Coach() {
  const q = useSearchParams();
  const a = q?.get('age');
  const age: CoachAge = a === 'child' || a === 'infant' ? a : 'adult';
  return <CprCoach initialAge={age} />;
}

export default function CprCoachPage() {
  return (
    <AppBrowseLayout maxWidth="680">
      <Suspense fallback={null}>
        <Coach />
      </Suspense>
    </AppBrowseLayout>
  );
}
