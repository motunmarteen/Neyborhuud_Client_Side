'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { GalleryVerticalEnd, Home, MessagesSquare, Shield } from 'lucide-react';
import { useScrollHideBottomNav } from '@/hooks/useScrollHideBottomNav';
import { useChatUnreadCount } from '@/hooks/useChatUnreadCount';
import { useSos } from '@/hooks/useSos';
import { useNeighborhoodEmergency } from '@/hooks/useNeighborhoodEmergency';
import { CreateSheet } from '@/components/navigation/CreateSheet';

/**
 * Design foundation F-07: the bottom bar.
 *
 *   My Huud · Feed · (SOS) · Chats · Sentinel        (owner 2026-12-11)
 *
 * - Icons only, no words under them (each still has a spoken name for screen readers).
 * - SOS sits raised in the middle, where ➕ Create used to be. Tap opens the SOS screen;
 *   press and hold sends a silent SOS (a white ring fills while you hold, so it is never by accident).
 * - Create now lives in the Feed's "What is happening around you?" card and the map's own buttons;
 *   both open the same Create sheet (OPEN_CREATE_SHEET), which stays mounted here.
 * - Sentinel opens every safety feature. Profile is the avatar in the top bar.
 *
 * Look: a floating white pill; the active tab is green with a short bar under it.
 */

interface BottomNavProps {
  /** Set true only when the nav should be fully hidden (e.g. map overlay). */
  hidden?: boolean;
}

const SOS_HOLD_MS = 800;

/** Window event that opens the ➕ Create sheet from anywhere. */
export const OPEN_CREATE_SHEET = 'nh-open-create-sheet';

function Tab({
  active,
  children,
  badge,
}: {
  active: boolean;
  children: React.ReactNode;
  badge?: number;
}) {
  return (
    <span className={`relative flex h-12 w-14 flex-col items-center justify-center gap-1.5 transition-colors ${active ? 'text-brand-green-dark' : 'text-muted'}`}>
      <span className={`relative transition-transform duration-200 ${active ? 'motion-safe:scale-110' : ''}`}>
        {children}
        {badge && badge > 0 ? (
          <span className="absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-red px-1 text-[9px] font-black text-white ring-2 ring-white">
            {badge > 9 ? '9+' : badge}
          </span>
        ) : null}
      </span>
      {/* Short bar under the active tab. */}
      <span aria-hidden className={`h-[3px] rounded-full transition-all duration-200 ${active ? 'w-5 bg-primary' : 'w-0 bg-transparent'}`} />
    </span>
  );
}

export function BottomNav({ hidden = false }: BottomNavProps) {
  const pathname = usePathname() || '/';
  const scrollHidden = useScrollHideBottomNav();
  const router = useRouter();
  const { phase: sosPhase, triggerSos, activeSos } = useSos();
  const { data: messageUnreadCount = 0 } = useChatUnreadCount();
  // An emergency near you: the SOS glow beats faster (was on the old floating SOS, removed 2026-12-11).
  const nearbyEmergency = useNeighborhoodEmergency();
  const [createOpen, setCreateOpen] = useState(false);
  const [createSub, setCreateSub] = useState<'poll' | 'lost_found' | null>(null);

  // Other screens (the map's "What is happening?" and "Report") open the same Create sheet;
  // Ask Huud can open the poll or lost & found form straight away (detail.sub).
  useEffect(() => {
    const open = (e: Event) => {
      const sub = (e as CustomEvent<{ sub?: 'poll' | 'lost_found' }>).detail?.sub;
      if (sub) setCreateSub(sub);
      else setCreateOpen(true);
    };
    window.addEventListener(OPEN_CREATE_SHEET, open);
    return () => window.removeEventListener(OPEN_CREATE_SHEET, open);
  }, []);

  // Feed and Chats (~330 KB) are fetched ahead only once the screen you opened has settled, and
  // never for people saving data: on 3G they used to compete with the map.
  const [ready, setReady] = useState<null | false>(false);
  useEffect(() => {
    const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (net?.saveData || /2g|3g/.test(net?.effectiveType ?? '')) return;
    const timer = setTimeout(() => setReady(null), 12_000);
    return () => clearTimeout(timer);
  }, []);

  // SOS button: tap opens the SOS screen; press and hold sends a silent SOS.
  const [holding, setHolding] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdFired = useRef(false);
  const clearHold = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHolding(false);
  };
  const startHold = () => {
    holdFired.current = false;
    clearHold();
    setHolding(true);
    holdTimer.current = setTimeout(() => {
      holdFired.current = true;
      setHolding(false);
      try {
        navigator.vibrate?.(30);
      } catch {
        /* no haptics */
      }
      if (sosPhase === 'idle') void triggerSos({ silent: true });
    }, SOS_HOLD_MS);
  };
  const onSosClick = () => {
    if (holdFired.current) {
      holdFired.current = false;
      return;
    }
    router.push('/sos');
  };

  // Never show a red "SOS on" for a silent SOS: someone looking at the phone must not see it.
  const sosActive =
    (sosPhase === 'pending' || sosPhase === 'active') && activeSos?.visibilityMode !== 'silent';
  const isHome = pathname === '/huud' || pathname === '/';
  const isFeed = pathname === '/feed' || pathname.startsWith('/feed/');
  const isChats = pathname.startsWith('/friendship') || pathname.startsWith('/chat') || pathname.startsWith('/messages') || pathname.startsWith('/communities');
  const isSentinel = pathname.startsWith('/safety') || pathname.startsWith('/sentinel');
  const isSos = pathname.startsWith('/sos');

  const tabClass = 'flex flex-1 justify-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

  return (
    <>
      <nav
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 select-none px-3 pb-[max(10px,env(safe-area-inset-bottom))] transition-transform duration-300 ease-out motion-reduce:transition-none ${
          hidden || scrollHidden ? 'translate-y-[calc(100%+1.5rem)]' : 'translate-y-0'
        }`}
        aria-label="Main navigation"
      >
        <div className="pointer-events-auto mx-auto flex h-[60px] max-w-xl items-center justify-around rounded-[28px] border border-[#E6EAF0] bg-white/[0.98] px-1 shadow-[0_10px_28px_rgba(29,36,51,0.16)] backdrop-blur">
          <Link
            href="/huud"
            onClick={(e) => {
              // Already on the map: stay.
              if (pathname === '/huud') e.preventDefault();
            }}
            className={tabClass}
            aria-label="My Huud"
            aria-current={isHome ? 'page' : undefined}
          >
            <Tab active={isHome}>
              <Home size={24} strokeWidth={isHome ? 2.4 : 1.9} aria-hidden />
            </Tab>
          </Link>

          <Link href="/feed" prefetch={ready} className={tabClass} aria-label="Feed" aria-current={isFeed ? 'page' : undefined}>
            <Tab active={isFeed}>
              <GalleryVerticalEnd size={24} strokeWidth={isFeed ? 2.4 : 1.9} aria-hidden />
            </Tab>
          </Link>

          {/* SOS, raised in the middle (owner 2026-12-11). */}
          <div className="flex flex-1 justify-center">
            <button
              type="button"
              onClick={onSosClick}
              onPointerDown={startHold}
              onPointerUp={clearHold}
              onPointerLeave={clearHold}
              onPointerCancel={clearHold}
              onContextMenu={(e) => e.preventDefault()}
              aria-label={sosActive ? 'SOS is on. Open SOS' : 'SOS. Tap to open, press and hold for a silent SOS'}
              aria-current={isSos ? 'page' : undefined}
              data-tour="sos"
              className={`nh-sos-btn relative -mt-8 grid h-[66px] w-[66px] place-items-center rounded-full border-[5px] border-white text-white shadow-[0_8px_22px_rgba(214,40,57,0.45)] transition-transform [touch-action:manipulation] [-webkit-touch-callout:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 motion-safe:active:scale-95 ${
                sosActive || nearbyEmergency ? 'nh-sos-btn--on' : ''
              }`}
            >
              {/* Soft halo so it reads as the emergency button without shouting. */}
              <span aria-hidden className="nh-sos-halo pointer-events-none absolute -inset-[5px] rounded-full" />
              {/* Hold ring: fills while you press and hold. */}
              <svg aria-hidden viewBox="0 0 56 56" className="pointer-events-none absolute inset-0 h-full w-full -rotate-90">
                <circle
                  cx="28"
                  cy="28"
                  r="25"
                  fill="none"
                  stroke="white"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={157.1}
                  strokeDashoffset={holding ? 0 : 157.1}
                  style={{ transition: holding ? `stroke-dashoffset ${SOS_HOLD_MS}ms linear` : 'stroke-dashoffset 150ms ease-out', opacity: holding ? 1 : 0 }}
                />
              </svg>
              <span className="relative font-heading text-[17px] font-black leading-none tracking-[0.04em]">SOS</span>
            </button>
          </div>

          <Link href="/chat" prefetch={ready} className={tabClass} aria-label={messageUnreadCount ? `Chats, ${messageUnreadCount} unread` : 'Chats'} aria-current={isChats ? 'page' : undefined}>
            <Tab active={isChats} badge={messageUnreadCount}>
              <MessagesSquare size={24} strokeWidth={isChats ? 2.4 : 1.9} aria-hidden />
            </Tab>
          </Link>

          <Link href="/sentinel" className={tabClass} aria-label="Sentinel: all your safety tools" aria-current={isSentinel ? 'page' : undefined}>
            <Tab active={isSentinel}>
              <Shield size={24} strokeWidth={isSentinel ? 2.4 : 1.9} aria-hidden />
            </Tab>
          </Link>
        </div>
      </nav>

      <CreateSheet open={createOpen} onClose={() => setCreateOpen(false)} sub={createSub} onSubClosed={() => setCreateSub(null)} />
    </>
  );
}
