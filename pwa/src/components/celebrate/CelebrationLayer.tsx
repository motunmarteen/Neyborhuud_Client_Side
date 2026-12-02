'use client';

/**
 * Your day (owner 2026-11-28): on your birthday, a special date or your NeyborHuud anniversary, the app
 * celebrates with you. A short confetti burst the first time you open the app that day, a greeting, and
 * a festive look for the whole day (only for you). Never during an SOS or on the SOS screen, and no
 * confetti when the phone asks for reduced motion.
 */

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { useSosContext } from '@/contexts/SosContext';
import { celebrateService, type CelebrateToday } from '@/services/celebrate.service';
import { firstOpenToday, greeting, occasionEmoji } from '@/lib/celebrate';

const QUIET = ['/sos', '/safety/panic-pin', '/alert', '/emergency'];

export function CelebrationLayer() {
  const { user } = useAuth();
  const pathname = usePathname() ?? '';
  const router = useRouter();
  const sos = useSosContext();
  const fired = useRef(false);

  const { data } = useQuery({
    queryKey: ['celebrate', 'today', user?.id],
    queryFn: async () => (await celebrateService.today()).data as CelebrateToday,
    enabled: !!user?.id,
    staleTime: 30 * 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  });

  const quiet = !!sos.activeSos || QUIET.some((p) => pathname.startsWith(p));
  const occasion = data?.celebrating?.[0]?.occasion;

  // The festive look for the day (globals.css: html[data-celebrate]).
  useEffect(() => {
    const el = document.documentElement;
    if (occasion && !quiet) el.dataset.celebrate = occasion;
    else delete el.dataset.celebrate;
    return () => {
      delete el.dataset.celebrate;
    };
  }, [occasion, quiet]);

  // Confetti and the greeting, once a day.
  useEffect(() => {
    if (!data || !user?.id || quiet || fired.current || !data.celebrating?.length) return;
    fired.current = true;
    if (!firstOpenToday(String(user.id), data.dayKey)) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) {
      void import('canvas-confetti').then(({ default: confetti }) => {
        const colors = ['#0E9F6E', '#F4B740', '#E8505B', '#3B82F6', '#FFFFFF'];
        confetti({ particleCount: 90, spread: 70, startVelocity: 42, origin: { x: 0.5, y: 0.35 }, colors, disableForReducedMotion: true, zIndex: 900 });
        setTimeout(() => confetti({ particleCount: 50, angle: 60, spread: 55, origin: { x: 0, y: 0.6 }, colors, disableForReducedMotion: true, zIndex: 900 }), 250);
        setTimeout(() => confetti({ particleCount: 50, angle: 120, spread: 55, origin: { x: 1, y: 0.6 }, colors, disableForReducedMotion: true, zIndex: 900 }), 400);
      });
    }
    const c = data.celebrating[0];
    const n = data.wishes.length;
    toast.success(`${occasionEmoji(c)} ${greeting(data.name, data.celebrating)}`, {
      id: 'celebrate-day',
      description: n ? `${n} ${n === 1 ? 'friend has' : 'friends have'} sent you wishes.` : 'Have a wonderful day.',
      duration: 8000,
      action: { label: n ? 'See wishes' : 'Open', onClick: () => router.push('/celebrate') },
    });
  }, [data, user?.id, quiet, router]);

  return null;
}
