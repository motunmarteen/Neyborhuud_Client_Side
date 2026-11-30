'use client';

/** Sentinel's own warnings near your home or work (red zones). Shown on the Alerts screen and the
 * Sentinel watches page (merge 7: alerts live in one place). */

import { useRedZoneAlerts } from '@/contexts/RedZoneAlertsContext';

const SEVERITY_LABEL: Record<string, string> = {
  critical: 'Critical',
  high: 'High',
  warning: 'Advisory',
};

export function RedZoneAlertsList() {
  const { alerts, loading, dismissAlert } = useRedZoneAlerts();

  if (loading && alerts.length === 0) {
    return (
      <div className="mt-3 mod-card rounded-2xl p-4">
        <div className="h-16 animate-pulse rounded-xl bg-black/5 " />
      </div>
    );
  }

  if (alerts.length === 0) {
    return (
      <div className="mt-3 mod-card rounded-2xl p-4 text-center text-xs" style={{ color: 'var(--neu-text-muted)' }}>
        No red-zone alerts for your area right now.
      </div>
    );
  }

  return (
    <div className="mt-3 mod-card divide-y overflow-hidden rounded-2xl">
      {alerts.map((a) => (
        <div key={a.id} className="flex items-start gap-3 p-4">
          <div className="mod-inset flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-brand-red">
            <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: '"FILL" 1' }}>
              shield
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold" style={{ color: 'var(--neu-text)' }}>{a.title}</p>
              <span className="rounded-full bg-brand-red/10 px-2 py-0.5 text-[13px] font-bold text-brand-red">
                {SEVERITY_LABEL[a.severity] ?? a.severity}
              </span>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--neu-text-muted)' }}>
              {a.message}
            </p>
            <p className="mt-1 text-[13px]" style={{ color: 'var(--neu-text-muted)' }}>
              {a.reason === 'work' ? 'Near your work area' : 'Near home'} · Score {a.threatScore}/10
            </p>
          </div>
          <button
            type="button"
            onClick={() => dismissAlert(a.id)}
            className="shrink-0 rounded-lg p-1.5 opacity-60 hover:opacity-100"
            aria-label="Dismiss alert"
          >
            <span className="material-symbols-outlined text-lg" style={{ color: 'var(--neu-text-muted)' }}>close</span>
          </button>
        </div>
      ))}
    </div>
  );
}
