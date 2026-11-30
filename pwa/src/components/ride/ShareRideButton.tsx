'use client';

/**
 * "Share my ride" (Ride Shield part 3): a private link for family without the app. Uses the phone's share
 * sheet (WhatsApp, SMS…) or copies the link. "Stop sharing" ends the link at once.
 */

import { useState } from 'react';
import { toast } from 'sonner';
import { tripService } from '@/services/trip.service';

export function ShareRideButton({ tripId, firstName, className = '' }: { tripId: string; firstName?: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<string | null>(null);

  const share = async () => {
    setBusy(true);
    try {
      const res = await tripService.shareTrip(tripId);
      const token = ((res as { data?: { token?: string } })?.data?.token ?? '') as string;
      if (!token) throw new Error('No link');
      const url = `${window.location.origin}/ride/${token}`;
      setLink(url);
      const text = `${firstName ? `${firstName} here. ` : ''}Follow my trip live until I arrive: ${url}`;
      const nav = navigator as Navigator & { share?: (d: { title?: string; text?: string; url?: string }) => Promise<void> };
      if (nav.share) {
        await nav.share({ title: 'Follow my trip', text, url }).catch(() => undefined);
      } else {
        await navigator.clipboard?.writeText(text).catch(() => undefined);
        toast.success('Link copied. Paste it to your family.');
      }
    } catch {
      toast.error("Couldn't make the link. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    setBusy(true);
    try {
      await tripService.stopShareTrip(tripId);
      setLink(null);
      toast.success('Sharing stopped. The link no longer works.');
    } catch {
      toast.error("Couldn't stop sharing. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)] ${className}`} aria-label="Share my ride">
      <p className="text-[15px] font-extrabold text-navy">Share my ride</p>
      <p className="text-[13px] text-muted">A private link for family without the app. It stops working when you arrive.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => void share()} className="h-10 rounded-full bg-primary px-4 text-[13px] font-bold text-white disabled:opacity-60">
          {link ? 'Share again' : 'Share link'}
        </button>
        {link ? (
          <button type="button" disabled={busy} onClick={() => void stop()} className="h-10 rounded-full bg-background px-4 text-[13px] font-bold text-navy disabled:opacity-60">
            Stop sharing
          </button>
        ) : null}
      </div>
      {link ? <p className="mt-2 break-all text-[12px] text-muted">{link}</p> : null}
    </section>
  );
}
