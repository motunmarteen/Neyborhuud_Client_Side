'use client';

/**
 * My people and check-ins (/safety/manage). Sentinel merge 7 (owner 2026-11-30): the old Overview, Alerts
 * and Tools tabs repeated the Sentinel home and the Alerts screen, so they are gone; their old links
 * open those screens instead. #guardians, #linkers and #status open My people.
 */

import { Suspense, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { BrowseTabStrip } from '@/components/layout/BrowseTabStrip';
import { DashboardCheckInsPanel } from '@/components/sentinel/dashboard/DashboardCheckInsPanel';
import { DashboardLiveStatusPanel } from '@/components/sentinel/dashboard/DashboardLiveStatusPanel';
import { MyPeoplePanel } from '@/components/sentinel/dashboard/MyPeoplePanel';
import { useSafetyDashboard } from '@/hooks/useSafetyDashboard';

export const dynamic = 'force-dynamic';

type Tab = 'people' | 'checkins';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'people', label: 'My people', icon: 'group' },
  { id: 'checkins', label: 'Check-ins', icon: 'check_circle' },
];

/** Old tabs that now live elsewhere. */
const MOVED: Record<string, string> = { alerts: '/alert', history: '/sos', tools: '/sentinel', overview: '/sentinel' };

function tabFromHash(): Tab {
  if (typeof window === 'undefined') return 'people';
  return window.location.hash.replace('#', '') === 'checkins' ? 'checkins' : 'people';
}

function Inner() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('people');
  const dash = useSafetyDashboard();

  useEffect(() => {
    const sync = () => {
      const moved = MOVED[window.location.hash.replace('#', '')];
      if (moved) router.replace(moved);
      else setTab(tabFromHash());
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [router]);

  const choose = (id: Tab) => {
    setTab(id);
    window.history.replaceState(null, '', `/safety/manage#${id}`);
  };

  return (
    <AppBrowseLayout
      maxWidth="920"
      header={<BrowseTabStrip tabs={TABS} activeId={tab} onChange={(id) => choose(id as Tab)} />}
    >
      <div className="space-y-5">
        {dash.error ? (
          <div className="rounded-2xl bg-red-soft px-4 py-3 text-sm text-[#B42318]">
            {dash.error}
            <button type="button" onClick={() => dash.setError(null)} className="ml-2 text-xs font-semibold underline">
              Dismiss
            </button>
          </div>
        ) : null}

        {tab === 'people' ? (
          <>
            <MyPeoplePanel />
            <DashboardLiveStatusPanel statusFeed={dash.statusFeed} onRefresh={dash.fetchData} onError={dash.setError} />
          </>
        ) : (
          <DashboardCheckInsPanel />
        )}
      </div>
    </AppBrowseLayout>
  );
}

export default function SafetyManagePage() {
  return (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  );
}
