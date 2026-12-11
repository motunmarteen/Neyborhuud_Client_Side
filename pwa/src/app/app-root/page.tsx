'use client';

/**
 * The app's front door (app.neyborhuud.com/ is rewritten here). Everyone goes to the live
 * map: members to My Huud, visitors to their area with a welcome card and "Join free"
 * (owner: no sign-up wall). This replaced the old dark splash screen (2026-10-18).
 */

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import apiClient from '@/lib/api-client';
import { resolvePostAuthRoute, validateStoredSession } from '@/lib/authSession';

export default function AppRoot() {
  const router = useRouter();
  useEffect(() => {
    // Straight to the map (owner 2026-12-11: opening the app took long with nothing shown).
    // Both answers of the old login check led to the map anyway, so nobody waits for the server:
    // the check still runs, in the background, and clears a dead session for next time.
    router.replace(resolvePostAuthRoute());
    if (apiClient.isAuthenticated()) void validateStoredSession();
  }, [router]);
  return <div className="min-h-screen bg-background" aria-busy="true" />;
}
