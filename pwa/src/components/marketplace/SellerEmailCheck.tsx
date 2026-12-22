'use client';

/**
 * "Confirm your email once to sell" (2026-12-22). The server only takes listings from members with
 * a confirmed email (anti-scam), but sign-up sends only the welcome message, so new sellers met
 * this wall only after filling the whole form, as a fake "check your connection" error. Now it is
 * the first thing on the Sell form, with the code sent on one tap.
 */

import { useState } from 'react';
import { EmailVerificationCard } from '@/components/auth/EmailVerificationCard';
import { authService } from '@/services/auth.service';
import { getApiErrorMessage } from '@/lib/apiErrors';

export function SellerEmailCheck({ email, onVerified }: { email: string; onVerified: () => void }) {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await authService.resendVerificationEmail(email);
      setSent(true);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Could not send the code. Please try again.');
      if (/already verified/i.test(msg)) onVerified();
      else setError(msg);
    } finally {
      setBusy(false);
    }
  };

  if (sent) return <EmailVerificationCard email={email} onVerified={onVerified} />;

  return (
    <div className="rounded-2xl border border-primary/25 bg-primary/10 p-4">
      <p className="text-[15px] font-bold text-navy">Confirm your email once to sell</p>
      <p className="mt-1 text-[13px] leading-relaxed text-navy/80">
        To keep the market safe from scams, sellers confirm their email first. We&apos;ll send a 6-digit code to{' '}
        <b className="break-all">{email}</b>. It takes a minute, and you only do it once.
      </p>
      {error ? <p role="alert" className="mt-2 text-[13px] font-bold text-brand-red">{error}</p> : null}
      <button
        type="button"
        onClick={() => void send()}
        disabled={busy}
        className="mt-3 min-h-11 w-full rounded-full bg-primary text-[15px] font-bold text-white disabled:opacity-60"
      >
        {busy ? 'Sending…' : 'Send me a code'}
      </button>
    </div>
  );
}
