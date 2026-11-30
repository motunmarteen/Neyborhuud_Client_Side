'use client';

/**
 * Ride Shield part 2 (owner 2026-11-30): when the server's ride check asks "Are you OK?" (the car stopped
 * too long, or left the route), this shows it wherever you are in the app, with the one I'm OK button.
 * No answer in 2 minutes and your guardians get a silent SOS; the toast says so plainly.
 */

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import socketService from '@/lib/socket';
import { useAuth } from '@/hooks/useAuth';
import { imOkMessage } from '@/lib/imOk';
import { safetyService, type ImOkResult } from '@/services/safety.service';

export function RideCheckListener() {
  const { user } = useAuth();
  const qc = useQueryClient();

  useEffect(() => {
    if (!user?.id) return;
    const onAsk = (p: { message?: string; deadline?: string }) => {
      void qc.invalidateQueries({ queryKey: ['sentinel'] });
      const left = p.deadline ? Math.max(15_000, Date.parse(p.deadline) - Date.now()) : 120_000;
      try {
        navigator.vibrate?.([200, 100, 200]);
      } catch {
        /* ignore */
      }
      toast.warning('Are you OK?', {
        id: 'ride-check',
        description: p.message ?? "Tap I'm OK, or your guardians get a silent SOS.",
        duration: left,
        action: {
          label: "I'm OK",
          onClick: async () => {
            try {
              const res = await safetyService.imOk();
              toast.success(imOkMessage(((res as { data?: ImOkResult })?.data ?? res) as ImOkResult));
              void qc.invalidateQueries({ queryKey: ['sentinel'] });
            } catch {
              toast.error("Couldn't reach the server. Tap I'm OK on the trip screen.");
            }
          },
        },
      });
    };
    const bind = () => socketService.getSocket()?.on('trip:are_you_ok', onAsk);
    const unbind = () => socketService.getSocket()?.off('trip:are_you_ok', onAsk);
    bind();
    const socket = socketService.getSocket();
    socket?.on('connect', bind);
    return () => {
      unbind();
      socket?.off('connect', bind);
    };
  }, [user?.id, qc]);

  return null;
}
