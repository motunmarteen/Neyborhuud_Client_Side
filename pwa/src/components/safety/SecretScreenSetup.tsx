'use client';

/**
 * "Put the secret screen on your home screen" (owner 2026-12-01). The Panic PIN only helps if the secret
 * unlock screen is on the phone, disguised. Saved, it appears as a plain "Notes" app with a notepad icon.
 */

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { safetyService } from '@/services/safety.service';

type Phone = 'iphone' | 'android' | 'other';

export function SecretScreenSetup() {
  const [phone, setPhone] = useState<Phone>('other');
  useEffect(() => {
    const ua = navigator.userAgent;
    setPhone(/iPhone|iPad|iPod/i.test(ua) ? 'iphone' : /Android/i.test(ua) ? 'android' : 'other');
  }, []);

  const steps: Record<Exclude<Phone, 'other'>, string[]> = {
    iphone: ['Tap Open the secret screen below (it opens in Safari).', 'Tap the Share button (the square with an arrow).', 'Tap Add to Home Screen, then Add. It is called Notes.'],
    android: ['Tap Open the secret screen below (it opens in Chrome).', 'Tap the ⋮ menu at the top right.', 'Tap Add to home screen (or Install), then Add. It is called Notes.'],
  };
  const shown: Exclude<Phone, 'other'>[] = phone === 'other' ? ['iphone', 'android'] : [phone];
  const [busy, setBusy] = useState(false);

  const open = async () => {
    // Open the tab first (phones block tabs opened after a wait), then point it at the screen with a fresh key.
    const tab = window.open('about:blank', '_blank');
    setBusy(true);
    try {
      const res = await safetyService.newPanicSecretKey();
      const key = ((res as { data?: { key?: string } })?.data?.key ?? '') as string;
      if (!key) throw new Error('no key');
      const url = `/safety/panic-pin/enter?k=${encodeURIComponent(key)}`;
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch {
      tab?.close();
      toast.error("Couldn't prepare the secret screen. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]" aria-labelledby="secret-h">
      <h2 id="secret-h" className="text-[15px] font-extrabold text-navy">Put the secret screen on your home screen</h2>
      <p className="mt-1 text-[13px] text-muted">
        It saves as a plain <strong>Notes</strong> app with a notepad icon, so nobody can tell what it is. If you are ever forced to open
        NeyborHuud, open Notes instead and type your Panic PIN.
      </p>
      {shown.map((k) => (
        <div key={k} className="mt-3">
          {shown.length > 1 ? <p className="text-[13px] font-bold text-navy">{k === 'iphone' ? 'iPhone' : 'Android'}</p> : null}
          <ol className="mt-1 flex flex-col gap-1.5">
            {steps[k].map((s, i) => (
              <li key={s} className="flex gap-2 text-[13px] text-navy">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-navy text-[11px] font-bold text-white">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </div>
      ))}
      <p className="mt-3 rounded-xl bg-amber-soft px-3 py-2 text-[12px] font-semibold text-navy">
        While setting it up, don&apos;t type your real Panic PIN there: it would send a real silent SOS. To rehearse, use Practice.
      </p>
      <button
        type="button"
        onClick={() => void open()}
        disabled={busy}
        className="mt-3 inline-flex h-9 items-center rounded-full bg-navy px-4 text-[13px] font-bold text-white disabled:opacity-60"
      >
        {busy ? 'Preparing…' : 'Open the secret screen'}
      </button>
      <p className="mt-2 text-[12px] text-muted">Opening it again makes a new one: save the new one and delete the old Notes icon.</p>
    </section>
  );
}
