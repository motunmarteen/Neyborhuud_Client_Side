'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { SentinelHowItWorks } from '@/components/sentinel/SentinelHowItWorks';
import { SentinelSubpageLayout } from '@/components/sentinel/SentinelSubpageLayout';
import { tripService, type Trip } from '@/services/trip.service';
import { RideCard } from '@/components/ride/RideCard';

// ─── helpers ──────────────────────────────────────────────────────────────────

function fmt(iso?: string) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function escalationColor(level: number): string {
  if (level === 0) return '#0E8A3E';
  if (level === 1) return '#eab308';
  if (level === 2) return '#f97316';
  return '#E5484D';
}

function minsAgo(iso?: string): string {
  if (!iso) return '—';
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m ago`;
}

// ─── component ────────────────────────────────────────────────────────────────

interface GuardianTripViewProps {
  /** The userId of the person being monitored (the trip owner) */
  userId: string;
  /** Display name for context (optional) */
  displayName?: string;
}

function GuardianTripViewInner({ userId, displayName: givenName }: GuardianTripViewProps) {
  const [trip, setTrip] = useState<Trip | null>(null);
  const [personName, setPersonName] = useState<string | null>(null);
  const displayName = givenName ?? personName ?? undefined;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await tripService.getTripGuardianView(userId);
      setTrip(res.data?.trip ?? null);
      const p = (res.data as { person?: { firstName?: string | null } | null } | undefined)?.person;
      if (p?.firstName) setPersonName(p.firstName);
      setLastRefresh(new Date());
    } catch (err: any) {
      if (err?.response?.status === 403) {
        setError("Only this person's guardians can follow their trips.");
      } else {
        setError(err?.response?.data?.message || err?.message || 'Failed to load trip data');
      }
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
    // Auto-refresh every 60 s when trip is active
    const interval = setInterval(() => void load(), 60_000);
    return () => clearInterval(interval);
  }, [load]);

  if (loading && !trip) {
    return (
      <div className="neu-card-sm rounded-2xl p-6 text-center">
        <p className="text-sm" style={{ color: 'var(--neu-text-muted)' }}>Loading trip data…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="neu-card-sm rounded-2xl p-4">
        <p className="text-sm text-brand-red">{error}</p>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="neu-card-sm rounded-2xl p-6 text-center">
        <p className="text-2xl mb-2">🟢</p>
        <p className="font-semibold" style={{ color: 'var(--neu-text)' }}>
          {displayName ?? 'This user'} has no active trip right now
        </p>
        <p className="text-xs mt-1" style={{ color: 'var(--neu-text-muted)' }}>
          You will receive a notification when they start a safe trip.
        </p>
        {lastRefresh && (
          <p className="text-[10px] mt-3" style={{ color: 'var(--neu-text-muted)' }}>
            Updated {minsAgo(lastRefresh.toISOString())}
            {' · '}
            <button onClick={load} className="underline">Refresh</button>
          </p>
        )}
      </div>
    );
  }

  const isPaused = !!trip.pausedAt;
  const isEscalated = trip.escalationLevel > 0;
  const sosAutoTriggered = !!(trip as any).linkedSosEventId;

  return (
    <div className="flex flex-col gap-3">
      {/* Auto-SOS triggered banner — shown prominently to guardian */}
      {sosAutoTriggered && (
        <div
          className="rounded-2xl p-4 border-2 flex flex-col gap-2"
          style={{ background: '#fef2f2', borderColor: '#E5484D' }}
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-status-danger" style={{ fontSize: '20px' }}>emergency</span>
            <p className="font-bold text-sm text-status-danger">🆘 SOS Activated — Requires Immediate Response</p>
          </div>
          <p className="text-xs" style={{ color: 'var(--neu-text-muted)' }}>
            <strong>Triggered automatically due to missed trip check-ins.</strong>{' '}
            {displayName ?? 'This user'} has not responded to{' '}
            {trip.missedCheckIns ?? 'multiple'} check-in alert
            {(trip.missedCheckIns ?? 0) !== 1 ? 's' : ''}.
            Their last known location and trip details have been shared with all guardians.
          </p>
          <p className="text-[11px] font-semibold" style={{ color: '#E5484D' }}>
            Please contact {displayName ?? 'them'} immediately or dispatch help.
          </p>
        </div>
      )}

      {trip.ride ? <RideCard ride={trip.ride} /> : null}

      {/* Status header */}
      <div
        className="rounded-2xl p-4"
        style={{
          background: isEscalated && trip.escalationLevel >= 3
            ? '#fef2f2'
            : isEscalated
            ? '#fffbeb'
            : 'var(--neu-bg)',
          border: isEscalated ? `1px solid ${escalationColor(trip.escalationLevel)}` : 'none',
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-bold text-sm" style={{ color: 'var(--neu-text)' }}>
              {displayName ?? 'Protégé'} is on a trip
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--neu-text-muted)' }}>
              {trip.originText} → {trip.destinationText}
            </p>
          </div>
          <span
            className="text-[13px] font-bold px-2 py-0.5 rounded-full"
            style={{
              background: escalationColor(trip.escalationLevel) + '22',
              color: escalationColor(trip.escalationLevel),
            }}
          >
            {trip.status}
          </span>
        </div>

        {isEscalated && !sosAutoTriggered && (
          <div className="mt-2 rounded-xl p-2" style={{ background: escalationColor(trip.escalationLevel) + '20' }}>
            <p className="text-xs font-semibold" style={{ color: escalationColor(trip.escalationLevel) }}>
              {`⚠️ Escalation Level ${trip.escalationLevel} — ${trip.missedCheckIns} missed check-in${trip.missedCheckIns !== 1 ? 's' : ''}`}
            </p>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
        <div className="neu-socket rounded-xl p-2">
          <p className="text-[13px]" style={{ color: 'var(--neu-text-muted)' }}>Progress</p>
          <p className="text-sm font-semibold mt-0.5" style={{ color: 'var(--neu-text)' }}>{trip.progressPercent ?? 0}%</p>
          <div className="mt-1 h-1.5 rounded-full bg-brand-surface overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: `${trip.progressPercent ?? 0}%`, background: 'var(--primary)' }}
            />
          </div>
        </div>
        <div className="neu-socket rounded-xl p-2">
          <p className="text-[13px]" style={{ color: 'var(--neu-text-muted)' }}>ETA</p>
          <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--neu-text)' }}>
            {trip.estimatedArrival ? fmt(trip.estimatedArrival) : fmt(trip.expectedArrival)}
          </p>
        </div>
        <div className="neu-socket rounded-xl p-2">
          <p className="text-[13px]" style={{ color: 'var(--neu-text-muted)' }}>Last Check-in</p>
          <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--neu-text)' }}>{minsAgo(trip.lastCheckIn)}</p>
        </div>
        <div className="neu-socket rounded-xl p-2">
          <p className="text-[13px]" style={{ color: 'var(--neu-text-muted)' }}>Deviation</p>
          <p
            className="text-xs font-semibold mt-0.5"
            style={{ color: (trip.routeDeviationMeters ?? 0) > 300 ? '#00B82E' : 'var(--neu-text)' }}
          >
            {trip.routeDeviationMeters ? `${trip.routeDeviationMeters.toFixed(0)} m` : '—'}
          </p>
        </div>
        <div className="neu-socket rounded-xl p-2">
          <p className="text-[13px]" style={{ color: 'var(--neu-text-muted)' }}>Missed Check-ins</p>
          <p
            className="text-xs font-semibold mt-0.5"
            style={{ color: (trip.missedCheckIns ?? 0) > 0 ? '#00B82E' : 'var(--neu-text)' }}
          >
            {trip.missedCheckIns ?? 0}
          </p>
        </div>
        {isPaused && (
          <div className="neu-socket rounded-xl p-2">
            <p className="text-[13px]" style={{ color: 'var(--neu-text-muted)' }}>Paused since</p>
            <p className="text-xs font-semibold mt-0.5 text-status-warning">{minsAgo(trip.pausedAt)}</p>
          </div>
        )}
      </div>

      {/* Notes */}
      {trip.notes && (
        <div className="neu-socket rounded-xl p-3">
          <p className="text-[13px]" style={{ color: 'var(--neu-text-muted)' }}>Trip notes</p>
          <p className="text-xs mt-1" style={{ color: 'var(--neu-text)' }}>{trip.notes}</p>
        </div>
      )}

      {/* Refresh row */}
      <div className="flex items-center justify-between">
        <p className="text-[10px]" style={{ color: 'var(--neu-text-muted)' }}>
          Auto-refreshes every 60 s · last updated {lastRefresh ? minsAgo(lastRefresh.toISOString()) : '—'}
        </p>
        <button
          onClick={load}
          disabled={loading}
          className="px-3 py-1.5 rounded-xl mod-chip text-xs"
          style={{ color: 'var(--primary)' }}
        >
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
    </div>
  );
}

// ─── Standalone page (/safety/trips/watch/[userId]) ───────────────────────────

function GuardianTripViewPageInner({ userId }: { userId: string }) {
  return (
    <SentinelSubpageLayout
      pageTitle="Guardian trip view"
      pageSubtitle="Live progress, check-ins, and escalation for someone you protect."
      icon="directions_walk"
      iconAccent="blue"
      backFallback={{ href: '/safety/trips', label: 'Safe trips' }}
    >
      <SentinelHowItWorks>
        When a protégé starts a safe trip, this view refreshes every minute with route progress,
        missed check-ins, and auto-SOS status. Contact them immediately if escalation or SOS
        appears.
      </SentinelHowItWorks>
      <GuardianTripViewInner userId={userId} />
    </SentinelSubpageLayout>
  );
}

export default function GuardianTripViewPage() {
  const params = useParams<{ userId: string }>();
  const userId = params?.userId ?? '';
  return (
    <Suspense>
      <GuardianTripViewPageInner userId={userId} />
    </Suspense>
  );
}
