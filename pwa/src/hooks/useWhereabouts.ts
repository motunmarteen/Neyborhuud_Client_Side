'use client';

/**
 * Am I in Nigeria right now? (diaspora mode, 2026-12-03). From the connection's country, asked
 * at most every 10 minutes. Private: only for this person's own screens.
 */

import { useQuery } from '@tanstack/react-query';
import { diasporaService, type Where } from '@/services/diaspora.service';

export function useWhereabouts(enabled = true) {
  return useQuery<Where>({
    queryKey: ['whereabouts'],
    queryFn: () => diasporaService.where(),
    staleTime: 10 * 60_000,
    retry: 1,
    enabled,
  });
}
