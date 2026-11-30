'use client';

/**
 * Sentinel Dashboard — guardians, status, alerts, tools (/safety/manage).
 * Linked from hub hero “Dashboard” (Huud Score template).
 */

import { Suspense, useEffect, useState } from 'react';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { BrowseTabStrip } from '@/components/layout/BrowseTabStrip';
import SosCountdownOverlay from '@/components/safety/SosCountdownOverlay';
import { DashboardActiveSosPanel } from '@/components/sentinel/dashboard/DashboardActiveSosPanel';
import { DashboardCheckInsPanel } from '@/components/sentinel/dashboard/DashboardCheckInsPanel';
import { DashboardHowItWorks } from '@/components/sentinel/dashboard/DashboardHowItWorks';
import { DashboardLiveStatusPanel } from '@/components/sentinel/dashboard/DashboardLiveStatusPanel';
import { MyPeoplePanel } from '@/components/sentinel/dashboard/MyPeoplePanel';
import { DashboardToolLinks } from '@/components/sentinel/dashboard/DashboardToolLinks';
import { SentinelDashboardHero } from '@/components/sentinel/dashboard/SentinelDashboardHero';
import { SosGuardianIncomingAlerts } from '@/components/sentinel/sos/SosGuardianIncomingAlerts';
import { SosRecentHistory } from '@/components/sentinel/sos/SosRecentHistory';
import { useGuardianAlerts } from '@/contexts/GuardianAlertsContext';
import { useSafetyDashboard } from '@/hooks/useSafetyDashboard';
import { useSos } from '@/hooks/useSos';

export const dynamic = 'force-dynamic';

type DashboardTab = 'overview' | 'people' | 'checkins' | 'alerts' | 'tools';

const TABS: { id: DashboardTab; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: 'dashboard' },
  { id: 'people', label: 'My people', icon: 'group' },
  { id: 'checkins', label: 'Check-ins', icon: 'check_circle' },
  { id: 'alerts', label: 'Alerts', icon: 'notifications' },
  { id: 'tools', label: 'Tools', icon: 'handyman' },
];

const HASH_TO_TAB: Record<string, DashboardTab> = {
  // Guardians and circle are one list now (merge 2); old links land there.
  people: 'people',
  guardians: 'people',
  linkers: 'people',
  status: 'people',
  checkins: 'checkins',
  alerts: 'alerts',
  history: 'alerts',
};

function tabFromHash(): DashboardTab {
  if (typeof window === 'undefined') return 'overview';
  const hash = window.location.hash.replace('#', '');
  return HASH_TO_TAB[hash] ?? 'overview';
}

function SafetyDashboardInner() {
  const [tab, setTab] = useState<DashboardTab>('overview');
  const sos = useSos();
  const { alerts } = useGuardianAlerts();
  const dash = useSafetyDashboard();

  useEffect(() => {
    setTab(tabFromHash());
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const setTabWithHash = (id: DashboardTab) => {
    setTab(id);
    const hash =
      id === 'people'
        ? '#people'
        : id === 'checkins'
            ? '#checkins'
            : id === 'alerts'
              ? '#alerts'
              : '';
    window.history.replaceState(null, '', `/safety/manage${hash}`);
  };

  return (
    <>
      <SosCountdownOverlay
        phase={sos.phase}
        secondsRemaining={sos.secondsRemaining}
        visibilityMode={sos.activeSos?.visibilityMode ?? 'normal'}
        onCancel={() => void sos.cancelSos('User cancelled countdown')}
      />
      <AppBrowseLayout
        maxWidth="920"
        header={
          <div className="flex flex-col gap-3">
            <BrowseTabStrip tabs={TABS} activeId={tab} onChange={(id) => setTabWithHash(id as DashboardTab)} />
          </div>
        }
      >
        <div className="space-y-5">
          {/* The summary card only on Overview, so My people and the rest start at the top (merge 2). */}
          {tab === 'overview' && (
            <SentinelDashboardHero
              acceptedGuardians={dash.acceptedGuardianCount}
              pendingIncoming={dash.pendingIncoming}
              activeEmergencyCount={dash.activeEmergencyCount}
              sosPhase={sos.phase}
              alertCount={alerts.length}
            />
          )}

          {dash.error && (
            <div className="mod-card rounded-2xl border border-brand-red/30 px-4 py-3 text-sm text-brand-red">
              {dash.error}
              {dash.dataStale && (
                <span className="block mt-1 text-xs font-normal opacity-80">
                  Showing the last data we loaded successfully — it may be out of date.
                </span>
              )}
              <button
                type="button"
                onClick={() => dash.setError(null)}
                className="ml-2 text-xs font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {tab === 'overview' && (
            <>
              <DashboardHowItWorks />
              <DashboardActiveSosPanel sos={sos} />
              {dash.pendingIncoming > 0 && (
                <button
                  type="button"
                  onClick={() => setTabWithHash('people')}
                  className="mod-card w-full rounded-2xl border border-primary/25 bg-primary/5 p-4 text-left"
                >
                  <p className="text-sm font-bold text-primary">
                    {dash.pendingIncoming === 1 ? '1 person is asking you' : `${dash.pendingIncoming} people are asking you`}
                  </p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--neu-text-muted)' }}>
                    Tap to review and accept
                  </p>
                </button>
              )}
            </>
          )}

          {tab === 'people' && (
            <div className="space-y-5">
              <MyPeoplePanel />
              <DashboardLiveStatusPanel
                statusFeed={dash.statusFeed}
                onRefresh={dash.fetchData}
                onError={dash.setError}
              />
            </div>
          )}

          {tab === 'checkins' && <DashboardCheckInsPanel />}

          {tab === 'alerts' && (
            <>
              <SosGuardianIncomingAlerts />
              <DashboardActiveSosPanel sos={sos} />
              <SosRecentHistory />
            </>
          )}

          {tab === 'tools' && <DashboardToolLinks activeEmergencyCount={dash.activeEmergencyCount} />}
        </div>
      </AppBrowseLayout>
    </>
  );
}

export default function SafetyDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      }
    >
      <SafetyDashboardInner />
    </Suspense>
  );
}
