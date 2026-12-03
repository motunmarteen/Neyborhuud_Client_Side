import type { ImOkResult } from '@/services/safety.service';

/** Plain sentence for what one "I'm OK" tap covered (Sentinel merge 1). */
export function imOkMessage(r: Partial<ImOkResult> | null | undefined): string {
  const parts: string[] = [];
  if (r?.checkIn) parts.push('check-in done');
  if (r?.trip) parts.push('trip timer reset');
  if (r?.status) parts.push('your people see you\'re safe');
  if (r?.answered) parts.push(r.answered === 1 ? 'the person checking on you was told' : `the ${r.answered} people checking on you were told`);
  if (!parts.length) return 'Done. Your people know you\'re OK.';
  const text = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  return `Done: ${text}.`;
}

/** Is something waiting for an "I'm OK"? A check-in or trip timer due within `soonMs`, or already missed. */
export function imOkDue(
  opts: { checkInDue?: string | null; tripDue?: string | null; missed?: boolean; asked?: boolean },
  now = Date.now(),
  soonMs = 10 * 60_000,
): boolean {
  if (opts.missed || opts.asked) return true;
  return [opts.checkInDue, opts.tripDue].some((d) => {
    const t = d ? Date.parse(d) : NaN;
    return Number.isFinite(t) && t - now <= soonMs;
  });
}
