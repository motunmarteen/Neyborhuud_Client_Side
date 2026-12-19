'use client';

/**
 * "Change my email" (owner 2026-12-19). Mainly for people who typed their email wrongly when
 * joining: reset links went to an address nobody reads. The change only happens when they open the
 * link we email to the NEW address, so a second typo can never lock them out.
 */

import { useState } from 'react';
import apiClient from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/apiErrors';
import { emailDomainChoices, suggestEmail, withDomain } from '@/lib/emailTypo';

const INPUT =
  'min-h-12 w-full rounded-2xl border border-line bg-white px-4 text-[15px] font-semibold text-navy outline-none placeholder:text-faint focus:border-primary';

export function ChangeEmailSection({ currentEmail }: { currentEmail?: string | null }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const fix = suggestEmail(email);
  const choices = fix ? [] : emailDomainChoices(email);
  const clean = email.trim().toLowerCase();
  const ready = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) && clean !== (currentEmail ?? '').toLowerCase() && pw.length > 0 && !busy;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiClient.post<{ sentTo: string }>('/auth/email/change', { newEmail: clean, password: pw });
      if (!res.success) throw new Error(res.message || 'Could not send the link');
      setSentTo(clean);
      setPw('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not send the link. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="py-3">
      <h2 className="px-1 font-heading text-base font-extrabold text-navy">Email</h2>
      <p className="mt-0.5 px-1 text-[13px] leading-relaxed text-muted">
        Password reset links go to this email. If it is wrong, change it here.
      </p>
      <div className="mt-2 rounded-[22px] bg-white px-4 py-3 shadow-[0_2px_10px_rgba(29,36,51,0.06)]">
        <p className="text-sm text-muted">Your email now</p>
        <p className="break-all text-[15px] font-bold text-navy">{currentEmail || 'None yet'}</p>

        {sentTo ? (
          <p role="status" className="mt-3 rounded-2xl bg-[#EAF6EE] px-3 py-2 text-sm text-navy">
            We&apos;ve sent a link to <b className="break-all">{sentTo}</b>. Open it to finish. Until then, your old email stays on
            your account. Check the spam folder too.
          </p>
        ) : null}

        {!open ? (
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setSentTo(null);
            }}
            className="mt-3 min-h-11 w-full rounded-full border border-line text-[15px] font-bold text-navy"
          >
            Change my email
          </button>
        ) : (
          <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-sm font-bold text-navy">New email</span>
              <input
                className={INPUT}
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </label>
            {choices.length ? (
              <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Choose your email ending">
                {choices.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setEmail(withDomain(email, d))}
                    className="min-h-9 shrink-0 rounded-full border border-line bg-white px-3 text-sm font-bold text-navy"
                  >
                    @{d}
                  </button>
                ))}
              </div>
            ) : null}
            {fix ? (
              <p className="text-sm text-navy" aria-live="polite">
                Did you mean{' '}
                <button type="button" onClick={() => setEmail(fix)} className="font-bold text-brand-green-dark underline">
                  {fix}
                </button>
                ?
              </p>
            ) : null}
            <label htmlFor="change-email-pw" className="text-sm font-bold text-navy">
              Your password
            </label>
            <div className="relative">
              <input
                id="change-email-pw"
                className={`${INPUT} pr-20`}
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={pw}
                onChange={(e) => setPw(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                className="absolute right-2 top-1/2 min-h-9 -translate-y-1/2 rounded-full px-3 text-xs font-bold text-muted"
              >
                {show ? 'Hide' : 'Show'}
              </button>
            </div>
            {error ? (
              <p role="alert" className="rounded-2xl bg-[#FDECEC] px-3 py-2 text-sm font-bold text-[#B42318]">
                {error}
              </p>
            ) : null}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setError(null);
                }}
                className="min-h-11 flex-1 rounded-full bg-background text-[15px] font-bold text-navy"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!ready}
                className="min-h-11 flex-[2] rounded-full bg-primary text-[15px] font-bold text-white disabled:opacity-50"
              >
                {busy ? 'Sending…' : 'Send me a link'}
              </button>
            </div>
            <p className="text-xs text-muted">We&apos;ll email a link to the new address. Your email changes when you open it.</p>
          </form>
        )}
      </div>
    </section>
  );
}
