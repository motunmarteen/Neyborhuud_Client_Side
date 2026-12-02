'use client';

/**
 * "Prove your home" (2026-12-02): night check-ins (3 nights in 14 days) and a utility bill checked by
 * the NeyborHuud team. The bill is kept private and deleted after the check. Exact addresses are never
 * shown to anyone.
 */

import Link from 'next/link';
import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/error-handler';
import { homeProofService, LEVEL_NAMES, type HomeProofStatus } from '@/services/homeProof.service';

const CARD = 'rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]';
const BTN = 'inline-flex min-h-10 items-center justify-center rounded-full px-4 text-[14px] font-extrabold disabled:opacity-50';

function here(): Promise<{ latitude: number; longitude: number; accuracy: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  });
}

export function HomeProofCard({ onChanged }: { onChanged?: () => void }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [provider, setProvider] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const { data, isLoading } = useQuery({
    queryKey: ['home-proof'],
    queryFn: async () => (await homeProofService.status()).data as HomeProofStatus,
  });
  const reload = () => {
    void qc.invalidateQueries({ queryKey: ['home-proof'] });
    onChanged?.();
  };

  const night = async () => {
    setBusy('night');
    try {
      const pos = await here();
      if (!pos) throw new Error('Turn on your location to check in.');
      const r = (await homeProofService.night(pos)).data;
      toast.success(r?.justVerified ? 'Your home is verified. Thank you.' : `Checked in for tonight: ${r?.done ?? 1} of ${r?.needed ?? 3} nights.`);
      reload();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const sendBill = async (file?: File | null) => {
    if (!file) return;
    setBusy('bill');
    try {
      await homeProofService.bill(file, provider.trim() || undefined);
      toast.success("Bill sent. We'll tell you when it's checked, then delete the photo.");
      setProvider('');
      reload();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  if (isLoading || !data) return <div className={`${CARD} h-40 animate-pulse`} aria-hidden />;
  const n = data.nights;

  return (
    <section className={CARD} aria-labelledby="home-proof-h">
      <h2 id="home-proof-h" className="font-heading text-base font-extrabold text-navy">Prove your home</h2>
      <p className="mt-1 text-[14px] text-muted">
        Your home proof: <strong className="text-navy">{LEVEL_NAMES[data.level] ?? LEVEL_NAMES[0]}</strong>. A stronger proof helps
        neighbours trust you. Nobody ever sees your exact address.
      </p>
      {!data.hasHome ? (
        <p className="mt-3 rounded-2xl bg-amber-soft p-3 text-[14px] text-navy">
          First save your home on the map.{' '}
          <Link href="/settings/places" className="font-bold text-brand-green-dark">Save my home</Link>
        </p>
      ) : (
        <>
          <div className="mt-4 rounded-2xl bg-background p-3">
            <p className="text-[15px] font-bold text-navy">🌙 Night check-ins</p>
            <p className="mt-0.5 text-[13px] text-muted">
              Tap once a night, between 9 pm and 6 am, while you&apos;re at home. {n.needed} different nights within {n.windowDays} days
              verifies your home.
            </p>
            <div className="mt-2 flex items-center gap-2" aria-label={`${n.done} of ${n.needed} nights`}>
              {Array.from({ length: n.needed }, (_, i) => (
                <span key={i} className={`h-3 w-8 rounded-full ${i < n.done ? 'bg-primary' : 'bg-line'}`} />
              ))}
              <span className="text-[13px] font-bold text-navy">{n.verified ? 'Done ✓' : `${n.done} of ${n.needed}`}</span>
            </div>
            {!n.verified ? (
              <button type="button" disabled={busy === 'night' || n.tonightDone || !n.isNightNow} onClick={() => void night()} className={`${BTN} mt-3 bg-navy text-white`}>
                {busy === 'night' ? 'Checking…' : n.tonightDone ? 'Done for tonight' : n.isNightNow ? "I'm at home tonight" : 'Opens at 9 pm'}
              </button>
            ) : null}
          </div>

          <div className="mt-3 rounded-2xl bg-background p-3">
            <p className="text-[15px] font-bold text-navy">🧾 Utility bill</p>
            {data.bill?.status === 'pending' ? (
              <p className="mt-1 text-[14px] text-navy">Your bill is waiting for a check. We&apos;ll tell you when it&apos;s done.</p>
            ) : data.bill?.status === 'approved' ? (
              <p className="mt-1 text-[14px] font-bold text-brand-green-dark">Approved ✓ The photo has been deleted.</p>
            ) : (
              <>
                {data.bill?.status === 'rejected' ? (
                  <p className="mt-1 rounded-xl bg-red-soft px-3 py-2 text-[13px] text-navy">Not approved: {data.bill.reason}</p>
                ) : null}
                <p className="mt-1 text-[13px] text-muted">
                  A photo of a recent electricity, water or waste bill (last 3 months) with your name and address. A NeyborHuud team
                  member checks it. It is kept private and deleted as soon as it is checked.
                </p>
                <input
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  maxLength={60}
                  placeholder="Who sent the bill? e.g. Ikeja Electric (optional)"
                  aria-label="Who sent the bill"
                  className="mt-2 h-10 w-full rounded-xl bg-white px-3 text-[14px] text-navy"
                />
                <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void sendBill(e.target.files?.[0])} aria-label="Photo of your bill" />
                <button type="button" disabled={busy === 'bill'} onClick={() => fileRef.current?.click()} className={`${BTN} mt-2 bg-primary text-white`}>
                  {busy === 'bill' ? 'Sending…' : 'Add a photo of my bill'}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
