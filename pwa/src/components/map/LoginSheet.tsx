'use client';

/**
 * "Welcome back" on the live map (Getting started restyle, 2026-10-18). Replaces the old dark
 * /login page, like the Join sheet replaced /signup. Email or @username plus password; after
 * signing in you go where you were heading (?next=) or stay on your map.
 */

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import apiClient from '@/lib/api-client';
import { getAuthErrorMessage } from '@/lib/error-handler';
import { parseSafeNextPath } from '@/lib/authSession';
import { useTranslation } from '@/lib/i18n';
import { emailDomainChoices, suggestEmail, withDomain } from '@/lib/emailTypo';

const INPUT =
  'min-h-12 w-full rounded-2xl border border-line bg-white px-4 text-[15px] font-semibold text-navy outline-none placeholder:text-faint focus:border-primary';

export function LoginSheet({ next, onClose, onJoin }: { next: string | null; onClose: () => void; onJoin: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { login, isLoggingIn } = useAuth();
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // After a wrong password: one tap emails a reset link (owner 2026-12-18: people retried 10+ times).
  const [reset, setReset] = useState<'idle' | 'sending' | 'sent'>('idle');
  const wrongPassword = !!error && /incorrect|invalid email or password/i.test(error);
  // "ada@gmial.com" -> "Did you mean ada@gmail.com?" (2026-12-19), as on Join.
  const emailFix = id.includes('@') ? suggestEmail(id.replace(/^@/, '')) : null;
  // Endings only once an @ is typed after a name: "@ada" is an @name, not an email.
  const domainChoices = emailFix ? [] : emailDomainChoices(id, { needAt: true });

  const sendReset = async () => {
    let who = id.trim();
    if (who.startsWith('@') && !who.slice(1).includes('@')) who = who.slice(1).trim();
    if (!who) return;
    setReset('sending');
    try {
      await apiClient.post('/auth/forgot-password', { identifier: who });
    } catch {
      /* same reply either way: never say whether an account exists */
    }
    setReset('sent');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setReset('idle');
    let identifier = id.trim();
    if (identifier.startsWith('@') && !identifier.slice(1).includes('@')) identifier = identifier.slice(1).trim();
    try {
      const res = await login({ identifier, password: pw });
      if (!res.success || !apiClient.isAuthenticated()) {
        setError(getAuthErrorMessage(res.message || 'Login failed'));
        return;
      }
      const safe = parseSafeNextPath(next);
      if (safe && safe !== '/huud') router.push(safe);
      else onClose();
    } catch (err) {
      setError(getAuthErrorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} aria-labelledby="login-h" className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[13px] font-bold text-brand-green-dark">{t('auth.login.kicker')}</p>
          <h2 id="login-h" className="font-heading text-xl font-black text-navy">
            {t('auth.login.title')}
          </h2>
        </div>
        <button type="button" onClick={onClose} aria-label={t('common.close')} className="grid h-10 w-10 place-items-center rounded-full bg-background text-navy">
          ✕
        </button>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-bold text-navy">{t('auth.login.identifier')}</span>
        <input
          className={INPUT}
          value={id}
          onChange={(e) => setId(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          inputMode="email"
          placeholder={t('auth.login.identifierHint')}
        />
      </label>
      {domainChoices.length ? (
        <div className="-mt-1 flex gap-2 overflow-x-auto pb-1" aria-label="Choose your email ending">
          {domainChoices.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setId(withDomain(id, d))}
              className="min-h-9 shrink-0 rounded-full border border-line bg-white px-3 text-sm font-bold text-navy"
            >
              @{d}
            </button>
          ))}
        </div>
      ) : null}
      {emailFix ? (
        <p className="text-sm text-navy" aria-live="polite">
          Did you mean{' '}
          <button type="button" onClick={() => setId(emailFix)} className="font-bold text-brand-green-dark underline">
            {emailFix}
          </button>
          ?
        </p>
      ) : null}
      <div className="flex flex-col gap-1">
        <label htmlFor="login-pw" className="text-sm font-bold text-navy">
          {t('auth.password')}
        </label>
        <div className="relative">
          <input
            id="login-pw"
            className={`${INPUT} pr-20`}
            type={show ? 'text' : 'password'}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            autoComplete="current-password"
          />
          <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-2 top-1/2 min-h-9 -translate-y-1/2 rounded-full px-3 text-xs font-bold text-muted">
            {show ? t('auth.hide') : t('auth.show')}
          </button>
        </div>
        <Link href="/forgot-password" className="self-end text-xs font-bold text-brand-green-dark">
          {t('auth.login.forgot')}
        </Link>
      </div>
      {error ? (
        <p role="alert" className="rounded-2xl bg-[#FDECEC] px-4 py-2 text-sm font-bold text-[#B42318]">
          {error}
        </p>
      ) : null}
      {wrongPassword ? (
        <div className="flex flex-col gap-2 rounded-2xl bg-[#EAF6EE] px-4 py-3">
          {reset === 'sent' ? (
            <p role="status" className="text-sm font-bold text-navy">
              Done. If that account exists, we&apos;ve emailed it a link to choose a new password. Check your spam folder too.
            </p>
          ) : (
            <>
              <p className="text-sm font-semibold text-navy">
                Can&apos;t remember it? If your phone made up a password when you joined, it may be in your saved passwords (Google Password Manager or iPhone Passwords). Or we&apos;ll email you a link to choose a new one.
              </p>
              <button
                type="button"
                onClick={() => void sendReset()}
                disabled={reset === 'sending'}
                className="min-h-11 rounded-full bg-brand-green-dark text-[15px] font-bold text-white disabled:opacity-60"
              >
                {reset === 'sending' ? 'Sending…' : 'Email me a reset link'}
              </button>
            </>
          )}
        </div>
      ) : null}
      <button
        type="submit"
        disabled={!id.trim() || !pw || isLoggingIn}
        className="min-h-10 rounded-full bg-primary text-[15px] font-bold text-white disabled:opacity-50"
      >
        {isLoggingIn ? t('auth.login.busy') : t('auth.login.submit')}
      </button>
      <p className="text-center text-sm font-semibold text-muted">
        {t('auth.login.newHere')}{' '}
        <button type="button" onClick={onJoin} className="font-bold text-brand-green-dark">
          {t('auth.login.join')}
        </button>
      </p>
    </form>
  );
}
