'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useSos } from '@/hooks/useSos';
import { useNeighborhoodEmergency } from '@/hooks/useNeighborhoodEmergency';
import { useSentinelBottomSheet } from '@/contexts/SentinelBottomSheetContext';
import { AppNavIcon } from '@/components/navigation/AppNavIcon';
import { useScrollHideBottomNav } from '@/hooks/useScrollHideBottomNav';

/**
 * True while the person is scrolling (and for a moment after). The floating SOS fades out then, so it
 * never sits over what they are reading (owner 2026-12-01: it covered map corners and switches).
 */
function useScrolling(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | null = null;
    const onScroll = () => {
      setOn(true);
      if (t) clearTimeout(t);
      t = setTimeout(() => setOn(false), 700);
    };
    // Capture: the app scrolls inside its own panel, not the window.
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll, { capture: true });
      if (t) clearTimeout(t);
    };
  }, []);
  return on;
}

export function FloatingSosButton() {
  const router = useRouter();
  const pathname = usePathname();
  const sos = useSos();
  const hasNeighborhoodEmergency = useNeighborhoodEmergency();
  const { openSheet } = useSentinelBottomSheet();
  const scrollHidden = useScrollHideBottomNav();
  const scrolling = useScrolling();

  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFired = useRef(false);

  const hidePaths = [
    '/',
    '/app-root',
    '/login',
    '/signup',
    '/forgot-password',
    '/reset-password',
    '/verify-email',
    '/verify-location',
    '/complete-profile',
    '/pick-community',
    '/setup-complete',
    '/welcome',
    // The avatar studio keeps Save at the bottom right; SOS stays one tap away on the Sentinel tab.
    '/avatar',
    // These screens already show SOS big on the page.
    '/sos',
    '/sentinel',
  ];

  if (
    pathname.startsWith('/chat/') ||
    hidePaths.some(p => pathname === p || pathname.startsWith(p + '/'))
  ) {
    return null;
  }

  // A silent SOS must not visibly announce itself anywhere in the UI —
  // that's the entire point of "silent". Treat it as idle for every visual
  // signal (ring, active state) even though sos.phase is genuinely 'active'
  // underneath, so guardians are still notified but the screen gives
  // nothing away to anyone watching it.
  const isSilentActive = sos.activeSos?.visibilityMode === 'silent';
  const visiblyActive = sos.phase !== 'idle' && !isSilentActive;

  const sosActive = pathname.startsWith('/sos') || pathname.startsWith('/safety') || visiblyActive;

  const startSosPress = () => {
    longPressFired.current = false;
    longPressTimer.current = setTimeout(() => {
      longPressFired.current = true;
      void sos.triggerSos({ silent: true });
    }, 600);
  };

  const cancelSosPress = (e: React.SyntheticEvent) => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    if (longPressFired.current) {
      e.preventDefault();
      e.stopPropagation();
      longPressFired.current = false;
      return;
    }
    if (e.type === 'pointerup' || e.type === 'touchend' || e.type === 'mouseup') {
      router.push('/sos');
    }
  };

  return (
    <div
      data-float-sos
      aria-hidden={scrolling && pathname !== '/huud' ? true : undefined}
      // On the map it needs a solid backing to stay easy to see over a dark night map.
      className={`fixed right-4 z-[40] w-14 h-14${pathname === '/huud' ? ' rounded-full bg-white shadow-[0_4px_14px_rgba(29,36,51,0.3)]' : ''}`}
      style={
        pathname === '/huud'
          ? // My Huud map (owner, 2026-10-16): just above the card on the right, opposite the ⋯ menu;
            // follows the card down when it is hidden.
            { bottom: 'calc(var(--app-bottomnav-h) + 3rem + var(--huud-dock, 0px))', transition: 'bottom 300ms ease-out' }
          : {
              // Float just above the bottom bar (F-07), or near the edge when the bar hides on scroll.
              bottom: scrollHidden ? 'calc(1.5rem + var(--safe-bottom))' : 'calc(var(--app-nav-bottom) + 0.75rem)',
              transition: 'bottom 400ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 200ms ease-out',
              // Out of the way while scrolling; back when the page is still.
              opacity: scrolling ? 0 : 1,
              pointerEvents: scrolling ? 'none' : undefined,
            }
      }
    >
      <div className="relative app-bottomnav__sos-glass app-bottomnav__glass app-bottomnav__glass--disc">
        <span
          className={`app-bottomnav__sos-ring ${(visiblyActive || hasNeighborhoodEmergency) ? 'app-bottomnav__sos-ring--live' : 'app-bottomnav__sos-ring--idle'}`}
          aria-hidden
        />
        <button
          type="button"
          onPointerDown={startSosPress}
          onPointerUp={cancelSosPress}
          onPointerLeave={() => {
            if (longPressTimer.current) clearTimeout(longPressTimer.current);
          }}
          onContextMenu={(e) => e.preventDefault()}
          className={`text-red-500 app-bottomnav__sos-btn${sosActive ? ' app-bottomnav__sos-btn--active' : ''}`}
          aria-current={sosActive ? 'page' : undefined}
          aria-label="SOS — tap to open command center, long-press for silent SOS"
          data-tour="sos"
        >
          <AppNavIcon name="sos" />
        </button>
      </div>
    </div>
  );
}
