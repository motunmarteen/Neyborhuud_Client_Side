'use client';

/**
 * What a detail page (job, service, help request...) shows when it can't show the item
 * (owner review 2026-12-02). "No longer here" only when the server says the item is gone (404);
 * any other problem (no internet, too many requests, a server hiccup) can be tried again.
 */

import Link from 'next/link';

const statusOf = (e: unknown) => (e as { response?: { status?: number } } | null)?.response?.status;

export function isGone(error: unknown): boolean {
  return !error || statusOf(error) === 404;
}

export function DetailLoadError({
  error,
  what,
  backHref,
  backLabel,
  onRetry,
}: {
  error: unknown;
  /** e.g. "job", "service", "help request" */
  what: string;
  backHref: string;
  backLabel: string;
  onRetry?: () => void;
}) {
  const gone = isGone(error);
  const message = error instanceof Error && error.message ? error.message : 'Please try again.';
  return (
    <div className="rounded-[22px] bg-white px-6 py-10 text-center shadow-[0_2px_10px_rgba(29,36,51,0.06)]" role="alert">
      <p className="font-heading text-[17px] font-extrabold text-navy">{gone ? `This ${what} is no longer here` : 'This did not load'}</p>
      <p className="mt-1 text-sm text-muted">{gone ? 'It may have been closed or removed.' : message}</p>
      <div className="mt-4 flex justify-center gap-2">
        {!gone && onRetry ? (
          <button type="button" onClick={onRetry} className="min-h-10 rounded-full bg-primary px-5 text-sm font-bold text-white">
            Try again
          </button>
        ) : null}
        <Link href={backHref} className="inline-flex min-h-10 items-center rounded-full bg-background px-5 text-sm font-bold text-navy">
          {backLabel}
        </Link>
      </div>
    </div>
  );
}
