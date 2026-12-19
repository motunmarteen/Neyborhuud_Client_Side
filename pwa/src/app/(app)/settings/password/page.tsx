'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { PremiumInput } from '@/components/ui/PremiumInput';
import { PasswordStrengthMeter } from '@/components/PasswordStrengthMeter';
import { authService } from '@/services/auth.service';
import { evaluatePasswordPolicy } from '@/lib/passwordPolicy';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';

export default function ChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem('neyborhuud_user');
    if (!raw) {
      toast.error('Sign in to change your password');
      router.replace('/login');
      return;
    }
    try {
      const u = JSON.parse(raw) as { email?: string; username?: string };
      if (typeof u.email === 'string') setEmail(u.email);
      if (typeof u.username === 'string') setUsername(u.username);
    } catch {
      /* ignore */
    }
  }, [router]);

  const policy = evaluatePasswordPolicy(newPassword, { email, username });
  const match = newPassword.length > 0 && confirm.length > 0 && newPassword === confirm;
  const canSubmit = policy.ok && match && currentPassword.length > 0 && !loading;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    try {
      await authService.changePassword(currentPassword, newPassword);
      toast.success('Password updated. Any other phones or browsers have been signed out.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirm('');
      router.push('/settings');
    } catch (err: unknown) {
      const ax = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const msg =
        ax.response?.data?.message ||
        ax.message ||
        'Could not update password';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppBrowseLayout>
      <div className="max-w-md mx-auto w-full py-2">
        {/* Same white cards as the other settings pages (owner review 2026-12-02). */}
        <div className="mb-3 rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]">
          <h1 className="font-heading text-[20px] font-extrabold text-navy">
            Change password
          </h1>
          <p className="mt-1 text-[14px] leading-relaxed text-muted">
            Use the same rules as sign-up (12+ characters, strength meter). Your
            email and username are checked so the password cannot contain those
            fragments.
          </p>
        </div>

        <form onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-4 rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]">
          <PremiumInput
            label="Current password"
            type="password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            icon="key"
            placeholder="••••••••"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <div className="flex flex-col gap-2">
            <PremiumInput
              label="New password"
              type="password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              icon="lock"
              placeholder="12+ chars, mixed case, number, symbol"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <PasswordStrengthMeter
              password={newPassword}
              email={email}
              username={username}
            />
          </div>
          <PremiumInput
            label="Confirm new password"
            type="password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            icon="lock"
            placeholder="••••••••"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            error={confirm.length > 0 && !match ? 'Passwords do not match' : undefined}
            success={match && confirm.length > 0}
            successText={match && confirm.length > 0 ? 'Matches' : undefined}
          />

          <button
            type="submit"
            disabled={!canSubmit}
            className={`mod-chip py-5 rounded-2xl mt-2 ${!canSubmit ? 'opacity-40 cursor-not-allowed' : ''}`}
          >
            <span
              className="text-[15px] font-bold text-navy"
            >
              {loading ? 'Saving…' : 'Update password'}
            </span>
          </button>
        </form>
      </div>
    </AppBrowseLayout>
  );
}
