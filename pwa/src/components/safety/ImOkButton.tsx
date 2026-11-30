'use client';

/**
 * The one "I'm OK" button (Sentinel merge 1, owner 2026-11-30). One tap does whatever applies: a due
 * check-in, a running trip's timer, and the "safe" status your people see. Location is added if the phone
 * gives it within a few seconds; the tap never waits on GPS for long.
 */

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { safetyService, type ImOkResult } from '@/services/safety.service';
import { getGeolocation } from '@/lib/nativeGeolocation';
import { imOkMessage } from '@/lib/imOk';
import { extractApiError } from '@/lib/safetyLocation';

async function quickLocation(): Promise<{ latitude: number; longitude: number } | undefined> {
  const geo = getGeolocation();
  if (!geo) return undefined;
  return new Promise((resolve) => {
    const done = (v?: { latitude: number; longitude: number }) => resolve(v);
    const timer = window.setTimeout(() => done(undefined), 4000);
    geo.getCurrentPosition(
      (p) => {
        window.clearTimeout(timer);
        done({ latitude: p.coords.latitude, longitude: p.coords.longitude });
      },
      () => {
        window.clearTimeout(timer);
        done(undefined);
      },
      { enableHighAccuracy: false, timeout: 4000, maximumAge: 120_000 },
    );
  });
}

export function ImOkButton({
  size = 'small',
  label = "I'm OK",
  className = '',
  onDone,
}: {
  size?: 'big' | 'small';
  label?: string;
  className?: string;
  onDone?: (r: ImOkResult) => void;
}) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  const press = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await safetyService.imOk(await quickLocation());
      const r = ((res as { data?: ImOkResult })?.data ?? res) as ImOkResult;
      toast.success(imOkMessage(r));
      void qc.invalidateQueries({ queryKey: ['sentinel'] });
      onDone?.(r);
    } catch (err) {
      toast.error(extractApiError(err, "Couldn't reach the server. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const look =
    size === 'big'
      ? 'min-h-14 w-full rounded-full bg-primary text-[17px] font-extrabold text-white'
      : 'min-h-10 rounded-full bg-primary px-5 text-sm font-bold text-white';

  return (
    <button type="button" onClick={() => void press()} disabled={busy} className={`${look} disabled:opacity-60 ${className}`}>
      {busy ? 'Sending…' : label}
    </button>
  );
}
