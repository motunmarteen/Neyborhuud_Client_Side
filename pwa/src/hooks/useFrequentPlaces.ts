"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { locationService } from "@/services/location.service";
import { getErrorMessage } from "@/lib/error-handler";
import { fansOutService } from "@/services/fansout.service";
import type { FrequentPlace } from "@/lib/frequentPlaces";

export function useMyPlaces(enabled = true) {
  return useQuery({
    enabled,
    queryKey: ["myPlaces"],
    queryFn: () => locationService.getMyPlaces(),
    staleTime: 60_000,
  });
}

export function useAddFrequentPlace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: locationService.addFrequentPlace,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myPlaces"] });
      toast.success("Place saved. Only you can see it.");
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

/** Fans-Out alerts on or off for one saved place (optimistic). */
export function usePlaceAlerts() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) => fansOutService.setPlaceAlerts(id, on),
    onMutate: async ({ id, on }) => {
      await qc.cancelQueries({ queryKey: ["myPlaces"] });
      const prev = qc.getQueryData<{ home: unknown; frequentPlaces: FrequentPlace[] }>(["myPlaces"]);
      if (prev) qc.setQueryData(["myPlaces"], { ...prev, frequentPlaces: prev.frequentPlaces.map((p) => (p.id === id ? { ...p, fansOut: on } : p)) });
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["myPlaces"], ctx.prev);
      toast.error(getErrorMessage(e));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["myPlaces"] }),
  });
}

export function useRemoveFrequentPlace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: locationService.removeFrequentPlace,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myPlaces"] });
      toast.success("Place removed");
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useConfirmHomeRefinement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => locationService.confirmHomeRefinement(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myPlaces"] });
      toast.success("Home address updated");
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useDismissHomeHint() {
  return useMutation({
    mutationFn: () => locationService.dismissHomeHint(),
  });
}
