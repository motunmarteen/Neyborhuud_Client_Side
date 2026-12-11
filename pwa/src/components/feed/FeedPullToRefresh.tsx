'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

/**
 * Pull down from the top of the Feed to refresh it (owner, 2026-12-11; this used to go back to the map).
 * The neyborhuud logo drops in with the finger while a green ring fills; let go past the line and
 * the logo bounces like a pin landing while the Feed reloads, then it tucks away again.
 */
const THRESHOLD = 72; // px of (damped) pull needed to refresh
const MAX_PULL = 120;
const MIN_SPIN_MS = 900; // keep the motion on screen long enough to be seen

type Phase = 'idle' | 'pulling' | 'refreshing' | 'done';

export function FeedPullToRefresh({
  scrollRef,
  onRefresh,
}: {
  scrollRef: RefObject<HTMLElement | null>;
  onRefresh: () => Promise<unknown>;
}) {
  const [pull, setPull] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const phaseRef = useRef<Phase>('idle');
  const refreshRef = useRef(onRefresh);
  useEffect(() => {
    refreshRef.current = onRefresh;
  }, [onRefresh]);

  const setP = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let startY: number | null = null;
    let startX = 0;
    let current = 0;
    let armed = false;

    const onStart = (e: TouchEvent) => {
      if (phaseRef.current === 'refreshing' || phaseRef.current === 'done') return;
      if (e.touches.length !== 1 || el.scrollTop > 0) {
        startY = null;
        return;
      }
      startY = e.touches[0].clientY;
      startX = e.touches[0].clientX;
      current = 0;
      armed = false;
    };

    const onMove = (e: TouchEvent) => {
      if (startY == null) return;
      const dy = e.touches[0].clientY - startY;
      const dx = e.touches[0].clientX - startX;
      const sideways = current === 0 && Math.abs(dx) > 10 && Math.abs(dx) > dy;
      if (dy <= 0 || el.scrollTop > 0 || sideways) {
        // Scrolling up, already scrolled, or a sideways swipe: not a pull.
        if (current > 0) {
          current = 0;
          setPull(0);
          setP('idle');
        }
        if (dy < -4 || sideways) startY = null; // tiny jitter at the start does not cancel
        return;
      }
      // Rubber band: easy at first, heavier the further you pull.
      current = Math.min(MAX_PULL, MAX_PULL * (1 - Math.exp(-dy / 160)));
      if (e.cancelable) e.preventDefault(); // stop the page bouncing / the browser's own refresh
      if (!armed && current >= THRESHOLD) {
        armed = true;
        try {
          navigator.vibrate?.(8);
        } catch {
          /* no haptics */
        }
      } else if (armed && current < THRESHOLD) armed = false;
      setPull(current);
      if (phaseRef.current !== 'pulling') setP('pulling');
    };

    const onEnd = async () => {
      if (startY == null) return;
      startY = null;
      if (current < THRESHOLD) {
        current = 0;
        setPull(0);
        setP('idle');
        return;
      }
      current = 0;
      setPull(THRESHOLD);
      setP('refreshing');
      try {
        await Promise.all([refreshRef.current(), new Promise((r) => setTimeout(r, MIN_SPIN_MS))]);
      } catch {
        /* the Feed shows its own error state */
      }
      setP('done');
      await new Promise((r) => setTimeout(r, 550));
      setPull(0);
      setP('idle');
    };

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', onEnd);
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onEnd);
    };
  }, [scrollRef]);

  const progress = Math.min(1, pull / THRESHOLD);
  const visible = phase !== 'idle' || pull > 0;
  const dragging = phase === 'pulling';
  // Ring: r=21 → circumference ≈ 131.95
  const C = 2 * Math.PI * 21;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 z-50 flex justify-center"
      style={{ top: 'calc(var(--safe-top) + 64px)' }}
    >
      <span className="sr-only">{phase === 'refreshing' ? 'Refreshing the Feed' : phase === 'done' ? 'Feed updated' : ''}</span>
      <div
        className="nh-ptr-chip relative flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-[0_6px_18px_rgba(29,36,51,0.16)]"
        style={{
          transform: `translateY(${visible ? pull - 56 : -80}px) scale(${phase === 'done' ? 0.9 : 0.55 + 0.45 * progress})`,
          opacity: visible ? Math.min(1, 0.25 + progress) : 0,
          transition: dragging ? 'none' : 'transform 380ms cubic-bezier(.2,1.3,.4,1), opacity 300ms ease',
        }}
      >
        <svg className={`absolute inset-0 h-12 w-12 -rotate-90 ${phase === 'refreshing' ? 'nh-ptr-ring-spin' : ''}`} viewBox="0 0 48 48" aria-hidden>
          <circle cx="24" cy="24" r="21" fill="none" stroke="var(--color-line)" strokeWidth="2.5" />
          <circle
            cx="24"
            cy="24"
            r="21"
            fill="none"
            stroke="var(--color-primary)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={phase === 'refreshing' ? C * 0.7 : phase === 'done' ? 0 : C * (1 - progress)}
            style={{ transition: dragging ? 'none' : 'stroke-dashoffset 300ms ease' }}
          />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icon-192.png"
          alt=""
          width={28}
          height={28}
          draggable={false}
          className={`relative h-7 w-7 select-none ${phase === 'refreshing' ? 'nh-ptr-logo-bounce' : ''}`}
          style={{
            transform: dragging ? `rotate(${(progress - 1) * 25}deg)` : undefined,
            transition: dragging ? 'none' : 'transform 300ms ease',
          }}
        />
      </div>
    </div>
  );
}
