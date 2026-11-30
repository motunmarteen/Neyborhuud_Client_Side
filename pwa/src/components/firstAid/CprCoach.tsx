'use client';

/**
 * CPR coach (owner 2026-11-30): keeps the beat at 110 pushes a minute (guideline 100–120) with a
 * tick and a short buzz, counts 30 pushes, then 2 breaths unless "hands-only" is on, shows the time,
 * and reminds you to swap every 2 minutes. Keeps the screen awake while running.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Call112Button } from '@/components/safety/Call112Button';
import { COACH, beatMs, type CoachAge } from '@/lib/firstAid';
import { FirstAidVisual } from '@/components/firstAid/FirstAidVisual';

type Phase = 'ready' | 'push' | 'breaths';

function tick(ctx: AudioContext | null, accent: boolean) {
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = accent ? 1320 : 880;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.09);
  } catch {
    /* sound not available */
  }
}

/**
 * While pushing, the coach fills the whole screen (owner 2026-11-30: the bottom menu jumped on every
 * beat and Stop was hard to find). It sits above the menu, the page can't scroll under it, and every
 * line has a fixed height so nothing moves except the count.
 */
function RunningScreen({ children }: { children: React.ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setHost(document.body);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  if (!host) return null;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="CPR coach running"
      className="fixed inset-0 z-[1000] flex flex-col items-center gap-3 overflow-hidden bg-[#B3261E] px-5 text-white"
      style={{ paddingTop: 'calc(var(--safe-top, 0px) + 16px)', paddingBottom: 'calc(var(--safe-bottom, 0px) + 16px)' }}
    >
      <div className="mx-auto flex h-full w-full max-w-md flex-col gap-3">{children}</div>
    </div>,
    host,
  );
}

export function CprCoach({ initialAge = 'adult' }: { initialAge?: CoachAge }) {
  const [age, setAge] = useState<CoachAge>(initialAge);
  const cfg = COACH[age];
  const [handsOnly, setHandsOnly] = useState<boolean>(cfg.handsOnlyDefault);
  const [phase, setPhase] = useState<Phase>('ready');
  const [count, setCount] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [beat, setBeat] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const wakeRef = useRef<{ release: () => Promise<void> } | null>(null);
  const timerRef = useRef<number | null>(null);
  const clockRef = useRef<number | null>(null);
  const countRef = useRef(0);

  useEffect(() => setHandsOnly(COACH[age].handsOnlyDefault), [age]);

  const stopTimers = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (clockRef.current) window.clearInterval(clockRef.current);
    timerRef.current = null;
    clockRef.current = null;
  };

  const runPushes = useCallback(() => {
    setPhase('push');
    countRef.current = 0;
    setCount(0);
    timerRef.current = window.setInterval(() => {
      countRef.current += 1;
      const n = countRef.current;
      setCount(n);
      setBeat((b) => !b);
      tick(ctxRef.current, n % 10 === 0);
      try {
        navigator.vibrate?.(40);
      } catch {
        /* ignore */
      }
      if (!handsOnly && n >= cfg.pushes) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        setPhase('breaths');
      }
    }, beatMs(cfg.bpm));
  }, [cfg.bpm, cfg.pushes, handsOnly]);

  const start = async () => {
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC && !ctxRef.current) ctxRef.current = new AC();
    } catch {
      ctxRef.current = null;
    }
    try {
      const nav = navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
      wakeRef.current = (await nav.wakeLock?.request('screen')) ?? null;
    } catch {
      wakeRef.current = null;
    }
    setSeconds(0);
    clockRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    runPushes();
  };

  const stop = () => {
    stopTimers();
    setPhase('ready');
    setCount(0);
    void wakeRef.current?.release().catch(() => undefined);
    wakeRef.current = null;
  };

  useEffect(() => () => {
    stopTimers();
    void wakeRef.current?.release().catch(() => undefined);
    void ctxRef.current?.close().catch(() => undefined);
  }, []);

  const mm = String(Math.floor(seconds / 60)).padStart(1, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  const swapDue = seconds > 0 && seconds % 120 < 6 && seconds >= 120;

  return (
    <div className="flex flex-col gap-4">
      <Call112Button />

      {phase === 'ready' ? (
        <section className="rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]">
          <h2 className="font-heading text-base font-extrabold text-navy">Who needs CPR?</h2>
          <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Age">
            {(['adult', 'child', 'infant'] as CoachAge[]).map((a) => (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={age === a}
                onClick={() => setAge(a)}
                className={`h-10 rounded-full px-4 text-[14px] font-bold ${age === a ? 'bg-navy text-white' : 'bg-background text-navy'}`}
              >
                {a === 'adult' ? 'Adult or teen' : a === 'child' ? 'Child' : 'Baby (under 1)'}
              </button>
            ))}
          </div>
          <FirstAidVisual visual={age === 'adult' ? 'cpr-adult' : age === 'child' ? 'cpr-child' : 'cpr-infant'} className="mt-3" />
          <p className="mt-3 text-[14px] text-navy">
            <strong>{cfg.hands}.</strong> Push {cfg.depth}, let the chest rise fully each time.
          </p>
          <label className="mt-3 flex items-center gap-2 text-[14px] text-navy">
            <input type="checkbox" checked={handsOnly} onChange={(e) => setHandsOnly(e.target.checked)} className="h-5 w-5" />
            Hands-only (no rescue breaths)
          </label>
          <button
            type="button"
            onClick={() => void start()}
            className="mt-4 flex min-h-[64px] w-full items-center justify-center rounded-full bg-[#B3261E] text-[20px] font-extrabold text-white active:scale-[0.98]"
          >
            Start pushing
          </button>
          <p className="mt-2 text-center text-[12px] text-muted">Turn your sound up. The phone buzzes on every push.</p>
        </section>
      ) : (
        <RunningScreen>
          <div className="flex w-full items-center justify-between gap-3">
            <p className="text-[17px] font-extrabold tabular-nums text-white/90">
              {mm}:{ss}
            </p>
            <a href="tel:112" className="flex h-11 items-center rounded-full bg-white px-5 text-[15px] font-extrabold text-[#B3261E] no-underline">
              Call 112
            </a>
          </div>
          <p className="h-6 text-center text-[15px] font-bold text-white/90">{swapDue ? 'Swap with someone if you can' : ''}</p>

          <div className="flex flex-1 flex-col items-center justify-center gap-5" aria-live="polite">
            {phase === 'push' ? (
              <>
                <div
                  className={`grid h-56 w-56 place-items-center rounded-full bg-white/15 transition-transform duration-100 motion-reduce:transition-none ${beat ? 'scale-95' : 'scale-100'}`}
                  aria-hidden
                >
                  <span className="font-heading text-[80px] font-extrabold leading-none tabular-nums">{handsOnly ? count : Math.min(count, cfg.pushes)}</span>
                </div>
                <p className="h-14 text-center text-[20px] font-extrabold leading-tight">
                  Push with every beat
                  <span className="block text-[16px] font-bold text-white/85">
                    {handsOnly ? 'Hard and fast, middle of the chest' : `${cfg.pushes - Math.min(count, cfg.pushes)} to go, then 2 breaths`}
                  </span>
                </p>
              </>
            ) : (
              <>
                <p className="text-center font-heading text-[30px] font-extrabold">Give 2 breaths</p>
                <p className="max-w-xs text-center text-[16px] text-white/90">
                  {age === 'infant' ? "Cover the baby's mouth and nose with your mouth." : 'Tilt the head back, lift the chin, pinch the nose.'} Watch the chest rise.
                </p>
                <button type="button" onClick={runPushes} className="min-h-[60px] w-full max-w-xs rounded-full bg-white text-[19px] font-extrabold text-[#B3261E]">
                  Done, keep pushing
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={stop}
            className="min-h-[60px] w-full rounded-full border-2 border-white bg-black/20 text-[19px] font-extrabold text-white"
          >
            Stop
          </button>
          <p className="text-center text-[13px] text-white/80">Stop only if they start breathing normally, or help takes over.</p>
        </RunningScreen>
      )}
    </div>
  );
}
