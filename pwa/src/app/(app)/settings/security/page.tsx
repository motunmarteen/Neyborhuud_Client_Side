'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Security alerts used to link here; sign-in safety lives on the Password page (2026-12-02). */
export default function SecurityRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/settings/password');
  }, [router]);
  return <div className="min-h-[50vh]" aria-busy="true" />;
}
