'use client';

/**
 * Alerts (Sentinel merge 7, owner 2026-11-30): the one screen for everything that needs your eyes.
 * Before, this was spread over /alert, the Alerts tab of the safety dashboard and the SOS Circle tab.
 *   1. For you: people you guard who pressed SOS, and how your people are.
 *   2. Happening now near you: live neighbour alerts (they expire in hours).
 *   3. Reports near you: lasting reports neighbours confirm.
 * Plus the 112 card and a way to tell neighbours.
 */

import Link from 'next/link';
import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useGuardianAlerts } from '@/contexts/GuardianAlertsContext';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { Call112Button } from '@/components/safety/Call112Button';
import { SosAlertsReadiness } from '@/components/safety/SosAlertsReadiness';
import { SosGuardianIncomingAlerts } from '@/components/sentinel/sos/SosGuardianIncomingAlerts';
import { SosGuardiansFeed } from '@/components/sentinel/sos/SosGuardiansFeed';
import { RedZoneAlertsList } from '@/components/sentinel/RedZoneAlertsList';
import { useAuth } from '@/hooks/useAuth';
import { useStarted } from '@/hooks/useStarted';
import { useSos } from '@/hooks/useSos';
import { POLICE_TEXT_NUMBER } from '@/lib/emergency';
import { contentService } from '@/services/content.service';
import { incidentService } from '@/services/incident.service';
import { formatTimeAgo } from '@/utils/timeAgo';

const CARD = 'rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]';

type Live = { _id: string; title?: string; body?: string; emergencyType?: string; severity?: string; createdAt: string; location?: { lga?: string; address?: string } };
type Rep = { _id: string; title: string; category?: string; severity?: string; createdAt: string; location?: { lga?: string; address?: string }; status?: string };

const ICON: Record<string, string> = {
  crime: '⚠️', danger: '🚧', missing_person: '🧍', fire: '🔥', accident: '🚗', suspicious_activity: '👀', suspicious: '👀',
  flood: '🌊', public_health: '🩺', infrastructure: '🕳️', utility: '💡', environmental: '🗑️', other: '📌',
};

function Row({ href, icon, title, sub, urgent }: { href: string; icon: string; title: string; sub: string; urgent?: boolean }) {
  return (
    <li>
      <Link href={href} className="flex min-h-14 items-center gap-3 py-2 no-underline">
        <span aria-hidden className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg ${urgent ? 'bg-red-soft' : 'bg-background'}`}>
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-[14px] font-bold ${urgent ? 'text-[#B42318]' : 'text-navy'}`}>{title}</span>
          <span className="block truncate text-[12px] text-muted">{sub}</span>
        </span>
        <span aria-hidden className="text-muted">›</span>
      </Link>
    </li>
  );
}

export default function AlertsPage() {
  const { user: rawUser } = useAuth();
  // The sign-in lives on the phone, so the server can't draw the signed-in parts; wait until the page
  // has started to show them (else React hydration error #418, live test 2026-11-30).
  const started = useStarted();
  const user = started ? rawUser : null;
  const sos = useSos();
  const shownSos = started && sos.phase !== 'idle' && sos.activeSos?.visibilityMode !== 'silent';
  const { refresh } = useGuardianAlerts();
  // Ask the server on open, so an SOS that started earlier shows (sockets only bring new ones).
  useEffect(() => {
    if (user) void refresh();
  }, [user, refresh]);

  const { data: live = [], isLoading: liveLoading } = useQuery({
    queryKey: ['alerts', 'live'],
    queryFn: async (): Promise<Live[]> => {
      const res = await contentService.getEmergencyFeed({ page: 1, limit: 10 });
      const r = res as unknown as { data?: Record<string, unknown> } & Record<string, unknown>;
      const d = (r.data && !Array.isArray((r.data as { content?: unknown }).content) && (r.data as { data?: unknown }).data ? (r.data as { data: unknown }).data : r.data ?? r) as Record<string, unknown>;
      const raw = (d?.content ?? d?.feed ?? d?.posts ?? (Array.isArray(d) ? d : [])) as Live[];
      return raw.filter((x, i, all) => all.findIndex((y) => y._id === x._id) === i);
    },
    staleTime: 60_000,
    enabled: !!user,
  });
  const { data: reports = [], isLoading: repLoading } = useQuery({
    queryKey: ['alerts', 'reports'],
    queryFn: async (): Promise<Rep[]> => {
      const res = await incidentService.list({ page: 1, limit: 10 });
      // The client already unwraps one level: the list is at res.data (res.data.data was always empty; 2026-12-02).
      const r = res as { data?: { incidents?: Rep[]; data?: { incidents?: Rep[] } } };
      return (r?.data?.incidents ?? r?.data?.data?.incidents ?? []) as Rep[];
    },
    staleTime: 60_000,
  });

  return (
    <AppBrowseLayout maxWidth="680">
      <div className="flex flex-col gap-4">
        <section className={CARD}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-heading text-[20px] font-extrabold text-navy">Alerts</h1>
              <p className="mt-1 text-[14px] text-muted">For you first, then what is happening near you.</p>
            </div>
            <Link href="/safety/tell-neighbours" className="inline-flex h-9 shrink-0 items-center rounded-full bg-[#B3261E] px-4 text-[13px] font-bold text-white no-underline">
              Tell neighbours
            </Link>
          </div>
        </section>

        {shownSos ? (
          <Link href="/sos" className="rounded-[22px] border-2 border-[#E5484D] bg-red-soft p-4 no-underline">
            <p className="text-[15px] font-extrabold text-[#B42318]">Your SOS is on</p>
            <p className="text-[13px] text-navy">Your guardians are being alerted. Open SOS to see who is coming.</p>
          </Link>
        ) : null}

        {user ? (
          <section aria-labelledby="for-you" className="flex flex-col gap-3">
            <h2 id="for-you" className="px-1 text-[13px] font-bold text-muted">For you</h2>
            <SosAlertsReadiness />
            <SosGuardianIncomingAlerts />
            <SosGuardiansFeed />
            <div>
              <p className="px-1 text-[14px] font-extrabold text-navy">Sentinel warnings near your home or work</p>
              <RedZoneAlertsList />
            </div>
          </section>
        ) : null}

        <section className={CARD} aria-labelledby="now-h">
          <div className="flex items-center justify-between">
            <h2 id="now-h" className="font-heading text-base font-extrabold text-navy">Happening now near you</h2>
            <Link href="/community-emergency" className="text-[13px] font-bold text-brand-green-dark">See all</Link>
          </div>
          {!user ? (
            <p className="mt-2 text-[14px] text-muted">Sign in to see live alerts in your area.</p>
          ) : liveLoading ? (
            <div className="mt-3 h-14 animate-pulse rounded-2xl bg-background" />
          ) : live.length === 0 ? (
            <p className="mt-2 text-[14px] text-muted">Nothing happening near you right now.</p>
          ) : (
            <ul className="mt-1 divide-y divide-line">
              {live.map((a) => (
                <Row
                  key={a._id}
                  href={`/feed?post=${a._id}`}
                  icon={ICON[a.emergencyType ?? ''] ?? '🚨'}
                  title={a.title || a.body || 'Alert'}
                  sub={[a.location?.address || a.location?.lga, formatTimeAgo(a.createdAt)].filter(Boolean).join(' · ')}
                  urgent={a.severity === 'critical'}
                />
              ))}
            </ul>
          )}
        </section>

        <section className={CARD} aria-labelledby="rep-h">
          <div className="flex items-center justify-between">
            <h2 id="rep-h" className="font-heading text-base font-extrabold text-navy">Reports near you</h2>
            <Link href="/incident-reports" className="text-[13px] font-bold text-brand-green-dark">See all</Link>
          </div>
          {repLoading ? (
            <div className="mt-3 h-14 animate-pulse rounded-2xl bg-background" />
          ) : reports.length === 0 ? (
            <p className="mt-2 text-[14px] text-muted">No reports near you yet.</p>
          ) : (
            <ul className="mt-1 divide-y divide-line">
              {reports.map((r) => (
                <Row
                  key={r._id}
                  href={`/incident-reports/${r._id}`}
                  icon={ICON[r.category ?? ''] ?? '📌'}
                  title={r.title}
                  sub={[r.location?.address || r.location?.lga, formatTimeAgo(r.createdAt)].filter(Boolean).join(' · ')}
                  urgent={r.severity === 'critical'}
                />
              ))}
            </ul>
          )}
        </section>

        <section className={CARD} aria-labelledby="num-h">
          <h2 id="num-h" className="font-heading text-base font-extrabold text-navy">Emergency number</h2>
          <Call112Button className="mt-3" />
          <a href={`sms:${POLICE_TEXT_NUMBER}`} className="mt-2 flex min-h-12 items-center justify-between rounded-2xl border border-line bg-white px-3 no-underline hover:bg-background">
            <span>
              <span className="block text-[14px] font-bold text-navy">Text the police</span>
              <span className="block text-[12px] text-muted">{POLICE_TEXT_NUMBER} · SMS or WhatsApp, for written details</span>
            </span>
            <span aria-hidden className="text-muted">›</span>
          </a>
        </section>

        <p className="px-2 text-[12px] leading-relaxed text-muted">
          Tip: meet marketplace buyers and sellers in daylight at a public spot, like your estate gate. Check items before you pay;
          NeyborHuud never holds money for you.
        </p>
      </div>
    </AppBrowseLayout>
  );
}
