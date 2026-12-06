'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ADS_PAUSED } from '@/lib/adsPaused';

/**
 * Adverts are paused (lib/adsPaused): the Ads pages, Ad Wall and "Book an ad" send people to the
 * map and show nothing meanwhile. Done in the browser so it also works in the static phone build.
 */
export default function AdsLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  useEffect(() => {
    if (ADS_PAUSED) router.replace('/huud');
  }, [router]);
  return ADS_PAUSED ? null : <>{children}</>;
}
