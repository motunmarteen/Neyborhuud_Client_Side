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
import { tripService } from '@/services/trip.service';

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
    // Ride Shield part 4: the driver is going very fast. Only you are told; reporting goes to your guardians.
    const onSpeed = (p: { tripId?: string; message?: string }) => {
      toast.warning('Very fast driving', {
        id: 'ride-speed',
        description: p.message ?? 'Your driver is going very fast. Ask them to slow down.',
        duration: 30_000,
        action: p.tripId
          ? {
              label: 'Tell my guardians',
              onClick: async () => {
                try {
                  await tripService.reportReckless(p.tripId!);
                  toast.success('Your guardians were told.');
                } catch {
                  toast.error("Couldn't send it. Try from the trip screen.");
                }
              },
            }
          : undefined,
      });
    };
    // Ride Shield part 5: traffic ahead, a faster way, or a neighbour's report ahead on the route.
    const onTraffic = (p: { title?: string; message?: string; kind?: string }) => {
      toast(p.title ?? 'On your route', { id: `ride-traffic-${p.kind ?? 'x'}`, description: p.message, duration: 15_000 });
    };
    // Ride Shield part 6: you're passing a Road Watch report. One tap keeps it honest for everyone.
    const onRoad = (p: { hazardId?: string; message?: string }) => {
      if (!p.hazardId) return;
      const answer = async (still: boolean) => {
        try {
          await safetyService.roadWatchVote(p.hazardId!, still);
          toast.success('Thanks for keeping the road honest.');
        } catch {
          /* it may have cleared already */
        }
      };
      toast('Road Watch', {
        id: `road-${p.hazardId}`,
        description: p.message ?? 'Is it still there?',
        duration: 30_000,
        action: { label: 'Still there', onClick: () => void answer(true) },
        cancel: { label: 'Gone', onClick: () => void answer(false) },
      });
    };
    const bind = () => {
      const s = socketService.getSocket();
      s?.on('trip:are_you_ok', onAsk);
      s?.on('trip:road_watch', onRoad);
      s?.on('trip:speed_warning', onSpeed);
      s?.on('trip:traffic', onTraffic);
    };
    const unbind = () => {
      const s = socketService.getSocket();
      s?.off('trip:are_you_ok', onAsk);
      s?.off('trip:road_watch', onRoad);
      s?.off('trip:speed_warning', onSpeed);
      s?.off('trip:traffic', onTraffic);
    };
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
