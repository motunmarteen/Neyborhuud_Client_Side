'use client';

import Link from 'next/link';
import { SentinelFeatureCard } from '@/components/sentinel/SentinelFeatureCard';
import { SentinelHowItWorks } from '@/components/sentinel/SentinelHowItWorks';
import { SentinelSectionHeader } from '@/components/sentinel/SentinelSectionHeader';
import { SentinelSubpageLayout } from '@/components/sentinel/SentinelSubpageLayout';
import { getSentinelFeature } from '@/lib/sentinel-catalog';
import { RedZoneAlertsList } from '@/components/sentinel/RedZoneAlertsList';

const SCAN_AREAS = [
  {
    icon: 'chat',
    title: 'Reported messages',
    body: 'Messages that people report to us for scams, threats or harassment.',
  },
  {
    icon: 'feed',
    title: 'Feed & posts',
    body: 'Surfaces harmful rumours, doxxing, and crisis misinformation in your Huud.',
  },
  {
    icon: 'storefront',
    title: 'Marketplace, jobs & events',
    body: 'Scans listings, offer messages, service posts, job posts, and events — not just the feed.',
  },
  {
    icon: 'location_on',
    title: 'Location context',
    body: 'Matches threats to your home area and any saved work place, not just where you are right now.',
  },
  {
    icon: 'gavel',
    title: 'Trust & reports',
    body: 'Counts reports from neighbours, so people reported again and again stand out.',
  },
] as const;

const RELATED = ['emergency', 'geofences', 'guardians'] as const;

export default function SentinelAiPage() {
  return (
    <SentinelSubpageLayout
      pageTitle="Threat alerts"
      pageSubtitle="Warnings about danger near your home and work, and what Sentinel looks at."
      icon="psychology"
      iconAccent="blue"
    >
      <div className="mod-card rounded-2xl bg-gradient-to-br from-brand-blue/12 via-[var(--neu-bg)] to-primary/6 p-5">
        <p className="text-[13px] font-bold text-brand-blue">
          Sentinel
        </p>
        <h2 className="mt-2 text-lg font-extrabold" style={{ color: 'var(--neu-text)' }}>
          Warnings before trouble reaches you
        </h2>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--neu-text-muted)' }}>
          Sentinel does not replace your guardians or the police. It helps you see danger early and
          points you to the right tool: SOS, a safe trip or an emergency report.
        </p>
      </div>

      <section>
        <div className="flex items-center justify-between gap-2">
          <SentinelSectionHeader
            title="Recent alerts near you"
            subtitle="Near your home and your saved work place"
          />
          <Link
            href="/safety/sentinel/settings"
            className="shrink-0 whitespace-nowrap text-xs font-semibold text-brand-blue no-underline hover:underline"
          >
            Alert settings
          </Link>
        </div>
        <RedZoneAlertsList />
      </section>

      <SentinelHowItWorks guide="sentinel-watch">
        <ol className="list-decimal space-y-2 pl-4 text-sm">
          <li>Sentinel scores public posts, listings and comments in your area for signs of danger (0 to 10). It never reads your chats.</li>
          <li>A score of 8 or more sends a Red Zone alert to people in that area. You choose which alerts reach you in Sentinel settings.</li>
          <li>
            For immediate danger, use{' '}
            <Link href="/sos" className="font-semibold text-brand-red hover:underline">
              SOS
            </Link>{' '}
            or{' '}
            <Link href="/safety/emergency" className="font-semibold text-primary hover:underline">
              Emergency report
            </Link>
            .
          </li>
        </ol>
      </SentinelHowItWorks>

      <section>
        <SentinelSectionHeader
          title="What Sentinel watches"
          subtitle="Public posts and listings only. Sentinel never reads your chats."
        />
        <div className="mt-3 mod-card divide-y overflow-hidden rounded-2xl">
          {SCAN_AREAS.map((row) => (
            <div key={row.title} className="flex gap-3 p-4">
              <div className="mod-inset flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-brand-blue">
                <span className="material-symbols-outlined text-[20px]">{row.icon}</span>
              </div>
              <div>
                <p className="text-sm font-bold" style={{ color: 'var(--neu-text)' }}>
                  {row.title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--neu-text-muted)' }}>
                  {row.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SentinelSectionHeader title="Related tools" subtitle="Open when Sentinel flags something actionable" />
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {RELATED.map((id) => {
            const f = getSentinelFeature(id);
            return f ? <SentinelFeatureCard key={id} feature={f} compact /> : null;
          })}
        </div>
      </section>
    </SentinelSubpageLayout>
  );
}
