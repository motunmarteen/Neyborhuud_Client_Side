'use client';

/**
 * "Share my ride" (Ride Shield part 3, owner 2026-11-30): the page family open from the link. No account
 * needed; the link is the key. Shows the first name, the car, where they are and arrival, and refreshes
 * on its own. It stops working when the trip ends or they turn sharing off.
 */

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { Call112Button } from '@/components/safety/Call112Button';
import { RideCard } from '@/components/ride/RideCard';
import { useStarted } from '@/hooks/useStarted';
import { mapsUrl } from '@/lib/guardian-alerts';
import { tripService, type RideLinkView } from '@/services/trip.service';

const CARD = 'rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]';
const time = (iso?: string | null) => (iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');

export default function RideLinkPage() {
  const started = useStarted();
  const { token } = useParams<{ token: string }>();
  const q = useQuery({
    queryKey: ['ride-link', token],
    queryFn: async (): Promise<RideLinkView> => {
      const res = await tripService.rideLink(token);
      return ((res as { data?: RideLinkView })?.data ?? res) as RideLinkView;
    },
    enabled: started && !!token,
    retry: false,
    refetchInterval: (query) => (query.state.data && !query.state.data.ended ? 20_000 : false),
  });
  const v = q.data;

  return (
    <AppBrowseLayout maxWidth="680">
      <div className="flex flex-col gap-4">
        {!started || q.isLoading ? (
          <div className="h-32 animate-pulse rounded-[22px] bg-white" />
        ) : q.isError || !v ? (
          <section className={CARD}>
            <h1 className="font-heading text-[20px] font-extrabold text-navy">This link has ended</h1>
            <p className="mt-1 text-[14px] text-muted">The trip is over, or they stopped sharing it.</p>
          </section>
        ) : v.ended ? (
          <section className={CARD}>
            <h1 className="font-heading text-[20px] font-extrabold text-navy">
              {v.arrived ? `✓ ${v.firstName} arrived` : `${v.firstName}'s trip has ended`}
            </h1>
            <p className="mt-1 text-[14px] text-muted">
              {v.destinationText}
              {v.endedAt ? ` · ${time(v.endedAt)}` : ''}
            </p>
          </section>
        ) : (
          <>
            <section className={CARD}>
              <h1 className="font-heading text-[20px] font-extrabold text-navy">{v.firstName} is on the way</h1>
              <p className="mt-1 text-[14px] text-muted">
                {v.originText} → {v.destinationText}
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-background" aria-label={`${v.progressPercent}% of the way`}>
                <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(3, Math.min(100, v.progressPercent))}%` }} />
              </div>
              <p className="mt-2 text-[13px] text-navy">
                {v.estimatedArrival ? `Arriving about ${time(v.estimatedArrival)}` : `Expected by ${time(v.expectedArrival)}`}
              </p>
            </section>

            {v.alert ? (
              <section className="rounded-[22px] border-2 border-[#E5484D] bg-red-soft p-4" role="alert">
                <p className="text-[16px] font-extrabold text-[#B42318]">An alert was raised on this trip</p>
                <p className="mt-1 text-[14px] text-navy">Call {v.firstName} now. If you can&apos;t reach them, call 112.</p>
                <Call112Button className="mt-3" />
              </section>
            ) : null}

            {v.ride ? (
              <RideCard
                ride={{
                  kind: v.ride.kind,
                  bookedPlate: v.ride.bookedPlate ?? undefined,
                  seenPlate: v.ride.plate ?? undefined,
                  plateMatch: v.ride.plateMatch ?? undefined,
                  colour: v.ride.colour ?? undefined,
                  model: v.ride.model ?? undefined,
                  driverName: v.ride.driverName ?? undefined,
                  photoUrl: v.ride.photoUrl ?? undefined,
                }}
              />
            ) : null}

            <section className={CARD}>
              <h2 className="text-[15px] font-extrabold text-navy">Where they are</h2>
              {v.location ? (
                <>
                  <p className="mt-1 text-[13px] text-muted">{v.lastSeenAt ? `Last updated ${time(v.lastSeenAt)}` : 'Location from their phone'}</p>
                  <a href={mapsUrl(v.location.lat, v.location.lng)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 items-center rounded-full bg-navy px-5 text-[14px] font-bold text-white no-underline">
                    Open in Maps
                  </a>
                </>
              ) : (
                <p className="mt-1 text-[14px] text-muted">Their phone hasn&apos;t sent a location yet.</p>
              )}
            </section>
          </>
        )}
        <p className="px-2 text-center text-[12px] text-muted">
          Shared from{' '}
          <Link href="/signup" className="font-bold text-brand-green-dark">
            NeyborHuud
          </Link>
          , free neighbourhood safety for Nigeria.
        </p>
      </div>
    </AppBrowseLayout>
  );
}
