'use client';

/**
 * Panic PIN entry — the actual duress-trigger surface.
 *
 * Deliberately NOT styled or labeled as a safety feature. This screen must
 * look like an unremarkable "Enter PIN to continue" gate to anyone watching
 * over the user's shoulder (the entire premise of a duress code). Do not
 * add the words "panic", "SOS", "safety", "duress", "guardian", or any
 * shield/alarm iconography to this file — that defeats the feature.
 *
 * On the correct PIN: fires a silent SOS in the background (guardians are
 * notified; nothing on this screen indicates it happened) and shows a plain
 * "Verified" confirmation, identical in tone to a wrong-PIN rejection.
 * On an incorrect PIN: shows a generic "Incorrect PIN" message, exactly
 * what a real PIN gate would show — no distinguishable behavior between
 * "wrong PIN" and "correct PIN but SOS failed to send" from what's visible
 * on screen.
 *
 * Reached from: bookmarking this URL directly (the intended real-world use —
 * see the settings page's warning about not labeling the bookmark). The
 * settings page's "Practice" entry point deliberately goes to a SEPARATE
 * route (`/safety/panic-pin/practice`) that looks identical but never calls
 * the real verify endpoint — see that file for why a shared "enter" screen
 * used for both real and practice use was unsafe.
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PanicPinKeypad } from '@/components/safety/PanicPinKeypad';
import { safetyService } from '@/services/safety.service';
import { getGeolocation } from '@/lib/nativeGeolocation';

function getCoords(): Promise<{ latitude: number; longitude: number } | null> {
  return new Promise((resolve) => {
    const geo = getGeolocation();
    if (!geo) {
      resolve(null);
      return;
    }
    geo.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 30_000 },
    );
  });
}

const KEY_STORE = 'nh_notes_k';
const keyShape = (k: string | null | undefined): k is string => !!k && /^[A-Za-z0-9_-]{30,64}$/.test(k);

/**
 * The key for this saved screen: from its own address (?k=, how the home-screen "Notes" starts), else
 * remembered on this phone. With it, the screen works even when not signed in (iPhone home-screen apps
 * have their own storage). The saved shortcut's address carries the key too (/api/notes-manifest).
 */
function useSecretKey(): string | null {
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => {
    let k: string | null = null;
    try {
      k = new URLSearchParams(window.location.search).get('k');
      if (keyShape(k)) localStorage.setItem(KEY_STORE, k);
      else k = localStorage.getItem(KEY_STORE);
    } catch {
      /* private mode */
    }
    if (!keyShape(k)) return;
    setKey(k);
    // The shortcut saved from this screen starts with the key in its address.
    let link = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'manifest';
      document.head.appendChild(link);
    }
    link.href = `/api/notes-manifest?k=${encodeURIComponent(k)}`;
  }, []);
  return key;
}

export default function EnterPinPage() {
  const router = useRouter();
  const secretKey = useSecretKey();

  const handleSubmit = async (pin: string) => {
    try {
      const coords = await getCoords();
      const where = { latitude: coords?.latitude, longitude: coords?.longitude };
      if (secretKey) await safetyService.verifyPanicKey({ key: secretKey, pin, ...where });
      else await safetyService.verifyPanicPin({ pin, ...where });
      // Identical presentation regardless of outcome — see file header.
      return { message: 'Verified.' };
    } catch {
      return { message: 'Incorrect PIN.' };
    }
  };

  return <PanicPinKeypad onSubmit={handleSubmit} onCancel={() => router.back()} />;
}
