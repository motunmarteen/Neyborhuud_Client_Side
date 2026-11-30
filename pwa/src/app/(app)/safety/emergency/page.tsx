'use client';

import { useCallback, useEffect, useState } from 'react';
import { SentinelSubpageLayout } from '@/components/sentinel/SentinelSubpageLayout';
import { WitnessReport } from '@/components/safety/WitnessReport';
import {
  safetyService,
  type Emergency,
  type EmergencyType,
  type AgencyName,
  type EmergencySource,
  type DispatchStatus,
} from '@/services/safety.service';
import type { IncidentReplay } from '@/types/api';
import { toast } from 'sonner';
import socketService from '@/lib/socket';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

// ─── Constants ────────────────────────────────────────────────────────────────

const EMERGENCY_TYPES: Array<{ value: EmergencyType; label: string; icon: string; agency: AgencyName }> = [
  { value: 'armed_robbery',     label: 'Armed Robbery',       icon: '🔫', agency: 'NPF' },
  { value: 'kidnapping',        label: 'Kidnapping',          icon: '🚨', agency: 'DSS' },
  { value: 'fire',              label: 'Fire',                icon: '🔥', agency: 'Fire Service' },
  { value: 'fire_emergency',    label: 'Fire Emergency',      icon: '🧯', agency: 'Fire Service' },
  { value: 'medical',           label: 'Medical',             icon: '🏥', agency: 'NEMA' },
  { value: 'medical_emergency', label: 'Medical Emergency',   icon: '🚑', agency: 'NEMA' },
  { value: 'accident',          label: 'Accident',            icon: '🚗', agency: 'FRSC' },
  { value: 'crime',             label: 'Crime',               icon: '🚔', agency: 'NPF' },
  { value: 'natural_disaster',  label: 'Natural Disaster',    icon: '🌊', agency: 'NEMA' },
  { value: 'security',          label: 'Security Threat',     icon: '🛡️', agency: 'NPF' },
  { value: 'harassment',        label: 'Harassment',          icon: '⚠️', agency: 'NPF' },
  { value: 'sos',               label: 'SOS (General)',       icon: '📡', agency: 'NPF' },
  { value: 'panic_button',      label: 'Panic Button',        icon: '🆘', agency: 'NPF' },
  { value: 'other',             label: 'Other',               icon: '❓', agency: 'NPF' },
];

const SEVERITY_LEVELS = [
  { value: 'low',      label: 'Low',      color: 'text-primary',  bg: 'bg-status-success/10 border-status-success/40' },
  { value: 'medium',   label: 'Medium',   color: 'text-amber-ink', bg: 'bg-amber-soft border-amber-300' },
  { value: 'high',     label: 'High',     color: 'text-brand-red', bg: 'bg-red-soft border-brand-red/40' },
  { value: 'critical', label: 'Critical', color: 'text-brand-red',    bg: 'bg-status-danger/15 border-status-danger/50' },
] as const;

const STATUS_BADGE: Record<Emergency['status'], string> = {
  active:      'bg-status-danger/15 text-status-danger border border-status-danger/40',
  responding:  'bg-status-warning/15 text-status-warning border border-status-warning/40',
  resolved:    'bg-status-success/10 text-status-success border border-status-success/40',
  false_alarm: 'bg-background text-[var(--neu-text-muted)] border border-black/[0.08]',
};

const SOURCE_LABEL: Record<EmergencySource, { icon: string; label: string }> = {
  manual_report:   { icon: '📋', label: 'Manual Report' },
  manual_sos:      { icon: '📱', label: 'Manual SOS' },
  trip_monitoring: { icon: '🚗', label: 'Trip Monitor' },
  geofence:        { icon: '🗺️', label: 'Geofence' },
};

const DISPATCH_BADGE: Record<DispatchStatus, string> = {
  pending:      'bg-amber-soft text-amber-ink border border-transparent',
  sent:         'bg-status-success/10 text-status-success border border-status-success/40',
  failed:       'bg-status-danger/12 text-status-danger border border-status-danger/40',
  not_required: 'bg-background text-[var(--neu-text-muted)] border border-black/[0.08]',
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function EmergencyPage() {
  // History
  const [history, setHistory]         = useState<Emergency[]>([]);
  const [historyLoading, setHLoading] = useState(false);

  // Active emergencies
  const [active, setActive]         = useState<Emergency[]>([]);
  const [activeLoading, setALoading] = useState(false);

  // Escalation
  const [escalating, setEscalating]   = useState<string | null>(null);
  const [cancelling, setCancelling]   = useState<string | null>(null);
  const [acknowledging, setAcknowledging] = useState<string | null>(null);
  const [acknowledgedIds, setAcknowledgedIds] = useState<Set<string>>(new Set());

  // Emergency history stats (GET /safety/emergency/stats)
  const [stats, setStats] = useState<{
    totalEmergencies: number;
    activeEmergencies: number;
    resolvedEmergencies: number;
    falseAlarms: number;
    avgResponseTimeMinutes: number;
  } | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  // Incident Replay
  const [replayData, setReplayData]       = useState<Record<string, IncidentReplay | null>>({});
  const [replayLoading, setReplayLoading] = useState<Record<string, boolean>>({});
  const [replayOpen, setReplayOpen]       = useState<Record<string, boolean>>({});

  const loadReplay = useCallback(async (emergencyId: string) => {
    if (replayLoading[emergencyId]) return;
    setReplayLoading((prev) => ({ ...prev, [emergencyId]: true }));
    setReplayOpen((prev) => ({ ...prev, [emergencyId]: true }));
    try {
      const res = await safetyService.getIncidentReplay(emergencyId);
      setReplayData((prev) => ({ ...prev, [emergencyId]: res.data ?? null }));
    } catch {
      setReplayData((prev) => ({ ...prev, [emergencyId]: null }));
    } finally {
      setReplayLoading((prev) => ({ ...prev, [emergencyId]: false }));
    }
  }, [replayLoading]);

  const loadHistory = useCallback(async () => {
    setHLoading(true);
    try {
      const res = await safetyService.getRecentEmergencies(10);
      setHistory(res.data?.emergencies || []);
    } catch {
      setHistory([]);
    } finally {
      setHLoading(false);
    }
  }, []);

  const loadActive = useCallback(async () => {
    setALoading(true);
    try {
      const res = await safetyService.getActiveEmergencies();
      setActive(res.data?.emergencies || []);
    } catch {
      setActive([]);
    } finally {
      setALoading(false);
    }
  }, []);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await safetyService.getEmergencyStats();
      setStats(res.data ?? null);
    } catch {
      setStats(null);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => { loadHistory(); loadActive(); loadStats(); }, [loadHistory, loadActive, loadStats]);

  // Dispatch status is decided asynchronously (a queued job may run well
  // after the initial load), so without this the page shows a stale
  // snapshot until the user happens to trigger a reload some other way.
  useEffect(() => {
    const onDispatchUpdate = (payload: {
      emergencyId: string;
      dispatchStatus: DispatchStatus;
      assignedAgency: AgencyName | null;
      dispatchedAt: string | null;
    }) => {
      const patch = (e: Emergency): Emergency =>
        e._id === payload.emergencyId
          ? {
              ...e,
              dispatchStatus: payload.dispatchStatus,
              assignedAgency: payload.assignedAgency ?? e.assignedAgency,
              ...(payload.dispatchStatus === 'sent' ? { status: 'responding' as const } : {}),
            }
          : e;

      setActive((prev) => prev.map(patch));
      setHistory((prev) => prev.map(patch));
    };

    const bind = () => socketService.getSocket()?.on('safety:emergency_dispatch_update', onDispatchUpdate);
    const unbind = () => socketService.getSocket()?.off('safety:emergency_dispatch_update', onDispatchUpdate);

    bind();
    // Socket may connect slightly after this effect runs — re-bind once it's ready.
    const t = setTimeout(bind, 1000);
    return () => {
      unbind();
      clearTimeout(t);
    };
  }, []);

  const handleEscalate = async (emergencyId: string) => {
    setEscalating(emergencyId);
    try {
      await safetyService.escalateEmergency(emergencyId);
      loadHistory();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Escalation failed');
    } finally {
      setEscalating(null);
    }
  };

  const handleResolve = async (emergencyId: string) => {
    try {
      await safetyService.resolveEmergency(emergencyId);
      loadHistory();
      loadActive();
      loadStats();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to resolve');
    }
  };

  /** "Never mind, that was a mistake" — distinct from Resolve. */
  const handleCancel = async (emergencyId: string) => {
    setCancelling(emergencyId);
    try {
      await safetyService.cancelEmergency(emergencyId, 'Reported by mistake');
      toast.success('Report cancelled.');
      loadHistory();
      loadActive();
      loadStats();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to cancel report');
    } finally {
      setCancelling(null);
    }
  };

  const handleAcknowledge = async (emergencyId: string) => {
    setAcknowledging(emergencyId);
    try {
      await safetyService.acknowledgeEmergency(emergencyId);
      setAcknowledgedIds((prev) => new Set(prev).add(emergencyId));
      toast.success('Acknowledged.');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to acknowledge');
    } finally {
      setAcknowledging(null);
    }
  };

  return (
    <SentinelSubpageLayout
      maxWidth="920"
      pageTitle="Someone else needs help"
      pageSubtitle="For you, use SOS. This is for helping someone else."
      icon="local_police"
      iconAccent="red"
    >
      {/* One emergency door (merge 3): the witness screen first, your past reports below. */}
      <WitnessReport onReported={() => { loadHistory(); loadActive(); }} />

            {/* Active Emergencies panel */}
            {(activeLoading || active.length > 0) && (
              <div className="neu-card-sm rounded-2xl p-5 border border-status-danger/30">
                <h2 className="mb-3 font-semibold text-brand-red">🔴 Active Emergencies</h2>
                {activeLoading ? (
                  <p className="text-sm text-[var(--neu-text-muted)]">Loading…</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {active.map((em) => {
                      const typeInfo = EMERGENCY_TYPES.find((t) => t.value === em.type);
                      const src = em.source ? SOURCE_LABEL[em.source] : null;
                      return (
                        <div key={em._id} className="flex items-center gap-3 rounded-xl border border-status-danger/25 bg-status-danger/8 px-4 py-3">
                          <span className="text-lg">{typeInfo?.icon ?? '⚠️'}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-navy">{typeInfo?.label ?? em.type}</p>
                            <p className="text-xs text-[var(--neu-text-muted)] truncate">{em.description || em.location?.address || '—'}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            {src && (
                              <span className="rounded-full bg-background border border-black/[0.08] px-2 py-0.5 text-xs text-[var(--neu-text-muted)]">
                                {src.icon} {src.label}
                              </span>
                            )}
                            {em.dispatchStatus && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-xs font-medium ${DISPATCH_BADGE[em.dispatchStatus]}`}
                                title="Automatic agency dispatch isn't connected yet — this only reflects our internal record, not a real notification sent to any agency."
                              >
                                {em.dispatchStatus === 'sent' ? '◐ Logged (not yet sent to any agency)' :
                                 em.dispatchStatus === 'failed' ? '✗ Not logged' :
                                 em.dispatchStatus === 'pending' ? '⏳ Pending' : 'Call 112 yourself'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Your reports so far */}
            {/* Only once there is something to count. */}
            {(stats?.totalEmergencies ?? 0) > 0 && (
              <div className="neu-card-sm rounded-2xl p-5">
                <h2 className="mb-3 font-semibold text-[var(--neu-text)]">Your reports so far</h2>
                {statsLoading && !stats ? (
                  <p className="text-sm text-[var(--neu-text-muted)]">Loading…</p>
                ) : stats ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <div className="rounded-lg bg-background p-3 text-center">
                      <p className="text-lg font-bold text-[var(--neu-text)]">{stats.totalEmergencies}</p>
                      <p className="text-[10px] text-[var(--neu-text-muted)]">Total reports</p>
                    </div>
                    <div className="rounded-lg bg-background p-3 text-center">
                      <p className="text-lg font-bold text-status-danger">{stats.activeEmergencies}</p>
                      <p className="text-[10px] text-[var(--neu-text-muted)]">Active</p>
                    </div>
                    <div className="rounded-lg bg-background p-3 text-center">
                      <p className="text-lg font-bold text-status-success">{stats.resolvedEmergencies}</p>
                      <p className="text-[10px] text-[var(--neu-text-muted)]">Resolved</p>
                    </div>
                    <div className="rounded-lg bg-background p-3 text-center">
                      <p className="text-lg font-bold text-status-warning">{stats.falseAlarms}</p>
                      <p className="text-[10px] text-[var(--neu-text-muted)]">False alarms</p>
                    </div>
                    <div className="rounded-lg bg-background p-3 text-center">
                      <p className="text-lg font-bold text-brand-blue">{stats.avgResponseTimeMinutes}m</p>
                      <p className="text-[10px] text-[var(--neu-text-muted)]">Avg. resolution time</p>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {/* Recent emergencies */}
            <div className="neu-card-sm rounded-2xl p-5">
              <h2 className="mb-4 font-semibold text-[var(--neu-text)]">Your recent reports</h2>

              {historyLoading ? (
                <p className="text-sm text-[var(--neu-text-muted)]">Loading…</p>
              ) : history.length === 0 ? (
                <p className="text-sm text-[var(--neu-text-muted)]">No recent emergencies.</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {history.map((em) => {
                    const typeInfo = EMERGENCY_TYPES.find((t) => t.value === em.type);
                    return (
                      <div
                        key={em._id}
                        className="flex flex-col gap-2 rounded-xl border border-black/[0.08] bg-background p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{typeInfo?.icon ?? '⚠️'}</span>
                            <div>
                              <p className="font-bold text-navy">
                                {typeInfo?.label ?? em.type}
                                {em.severity && (
                                  <span className={`ml-2 text-xs ${SEVERITY_LEVELS.find((s) => s.value === em.severity)?.color ?? ''}`}>
                                    [{em.severity}]
                                  </span>
                                )}
                              </p>
                              {em.description && (
                                <p className="text-xs text-[var(--neu-text-muted)] mt-0.5">{em.description}</p>
                              )}
                            </div>
                          </div>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[em.status]}`}>
                            {em.status}
                          </span>
                        </div>

                        {/* Agency + source + dispatch info */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--neu-text-muted)]">
                          {em.assignedAgency && (
                            <span className="flex items-center gap-1">
                              🏛️ <strong className="text-brand-blue">{em.assignedAgency}</strong>
                            </span>
                          )}
                          {em.source && SOURCE_LABEL[em.source] && (
                            <span className="rounded-full bg-background border border-black/[0.08] px-2 py-0.5">
                              {SOURCE_LABEL[em.source].icon} {SOURCE_LABEL[em.source].label}
                            </span>
                          )}
                          {em.dispatchStatus && em.dispatchStatus !== 'not_required' && (
                            <span
                              className={`rounded-full px-2 py-0.5 font-medium ${DISPATCH_BADGE[em.dispatchStatus]}`}
                              title="Internal record only — not a real agency notification."
                            >
                              {em.dispatchStatus === 'sent' ? '◐ Logged' :
                               em.dispatchStatus === 'failed' ? '✗ Not logged' : '⏳ Pending'}
                            </span>
                          )}
                          <span className="ml-auto">{new Date(em.createdAt).toLocaleString()}</span>
                        </div>

                        {/* Actions */}
                        {em.status === 'active' && (
                          <div className="flex flex-wrap gap-2 mt-1">
                            {!em.agencyNotified && (
                              <button
                                onClick={() => handleEscalate(em._id)}
                                disabled={escalating === em._id}
                                className="flex-1 rounded-lg bg-brand-red py-1.5 text-xs font-medium text-white hover:bg-[#D23A40] disabled:opacity-50"
                                title="Marks this as logged in our system — does not contact any agency. Call directly for real dispatch."
                              >
                                {escalating === em._id ? 'Marking…' : '📋 Mark as logged (not a real dispatch)'}
                              </button>
                            )}
                            <button
                              onClick={() => handleAcknowledge(em._id)}
                              disabled={acknowledging === em._id || acknowledgedIds.has(em._id)}
                              className="flex-1 rounded-lg bg-background py-1.5 text-xs font-medium text-brand-blue hover:bg-brand-surface disabled:opacity-50"
                            >
                              {acknowledgedIds.has(em._id)
                                ? '✓ Acknowledged'
                                : acknowledging === em._id
                                ? 'Acknowledging…'
                                : '👁 Acknowledge'}
                            </button>
                            <button
                              onClick={() => handleResolve(em._id)}
                              className="flex-1 rounded-lg bg-background py-1.5 text-xs font-medium text-[var(--neu-text-muted)] hover:bg-brand-surface"
                            >
                              ✓ Resolve
                            </button>
                            <button
                              onClick={() => handleCancel(em._id)}
                              disabled={cancelling === em._id}
                              className="flex-1 rounded-lg bg-background py-1.5 text-xs font-medium text-status-warning hover:bg-brand-surface disabled:opacity-50"
                            >
                              {cancelling === em._id ? 'Cancelling…' : '✕ Cancel (mistake)'}
                            </button>
                          </div>
                        )}

                        {/* Timeline replay (not shown for false alarms) */}
                        {(em.type as string) !== 'false_alarm' && (
                          <div className="mt-1">
                            <button
                              onClick={() => {
                                if (replayOpen[em._id] && replayData[em._id] !== undefined) {
                                  setReplayOpen((prev) => ({ ...prev, [em._id]: false }));
                                } else {
                                  loadReplay(em._id);
                                }
                              }}
                              className="w-full rounded-lg border border-black/[0.08] py-1.5 text-xs font-medium text-[var(--neu-text-muted)] hover:border-brand-blue hover:text-brand-blue transition-colors"
                            >
                              {replayLoading[em._id]
                                ? '⏳ Loading timeline…'
                                : replayOpen[em._id]
                                ? '▲ Hide Timeline'
                                : '🎬 View Incident Timeline'}
                            </button>

                            {replayOpen[em._id] && !replayLoading[em._id] && (
                              <div className="mt-2 rounded-xl border border-black/[0.08] bg-background p-3">
                                {!replayData[em._id] ? (
                                  <p className="text-xs text-brand-red">Failed to load timeline.</p>
                                ) : (
                                  <>
                                    {/* Summary stats */}
                                    <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                                      {[
                                        { label: 'Total Events', value: replayData[em._id]!.summary.totalEvents },
                                        { label: 'Location Pings', value: replayData[em._id]!.summary.locationPings },
                                        { label: 'Chat Messages', value: replayData[em._id]!.summary.chatMessages },
                                        { label: 'System Events', value: replayData[em._id]!.summary.systemEvents },
                                      ].map(({ label, value }) => (
                                        <div key={label} className="rounded-lg bg-background p-2 text-center">
                                          <p className="text-base font-bold text-brand-blue">{value}</p>
                                          <p className="text-[10px] text-[var(--neu-text-muted)]">{label}</p>
                                        </div>
                                      ))}
                                    </div>

                                    {/* Clock drift warning */}
                                    {replayData[em._id]!.summary.clockDriftFlaggedPings > 0 && (
                                      <div className="mb-3 rounded-lg bg-green-soft p-2 text-xs text-primary">
                                        ⚠️ {replayData[em._id]!.summary.clockDriftFlaggedPings} location ping(s) flagged for clock drift — timestamps may be inaccurate.
                                      </div>
                                    )}

                                    {/* Timeline entries */}
                                    <div className="flex flex-col gap-1.5">
                                      {replayData[em._id]!.timeline.map((entry, idx) => {
                                        const icon =
                                          entry.type === 'location_ping' ? '📍'
                                          : entry.type === 'chat_message' ? '💬'
                                          : '⚙️';
                                        return (
                                          <div
                                            key={idx}
                                            className={`flex items-start gap-2 rounded-lg px-2 py-1.5 ${
                                              entry.clockDriftFlagged
                                                ? 'bg-amber-soft'
                                                : 'bg-background'
                                            }`}
                                          >
                                            <span className="shrink-0 text-sm">{icon}</span>
                                            <div className="min-w-0 flex-1">
                                              <p className="truncate text-xs text-[var(--neu-text-muted)]">
                                                {entry.data?.content
                                                  ?? entry.data?.event
                                                  ?? entry.data?.address
                                                  ?? `${entry.source} · ${entry.type.replace('_', ' ')}`}
                                              </p>
                                              <p className="text-[10px] text-[var(--neu-text-muted)]">
                                                {new Date(entry.timestamp).toLocaleTimeString('en-NG', {
                                                  hour: '2-digit',
                                                  minute: '2-digit',
                                                  second: '2-digit',
                                                })}
                                                {entry.clockDriftFlagged && (
                                                  <span className="ml-1 text-amber-ink">⚠️ drift</span>
                                                )}
                                              </p>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

    </SentinelSubpageLayout>
  );
}
