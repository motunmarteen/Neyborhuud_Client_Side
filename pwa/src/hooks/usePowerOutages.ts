'use client';

/**
 * Where neighbours say the light is off (owner report 2026-12-02): asks the server for "No light"
 * areas around the map view and hands them to the 3D houses, whose windows stay dark there at night.
 * Only at street zoom (where the houses show), when the map stops moving, and every 3 minutes.
 */

import { useEffect } from 'react';
import type * as maplibregl from 'maplibre-gl';
import apiClient from '@/lib/api-client';
import { setToyOutages, type OutageZone } from '@/lib/toyWorld/constants';
import { setLampOutages } from '@/lib/mapNight';

const STREET_ZOOM = 14;

export function usePowerOutages(map: maplibregl.Map | null) {
  useEffect(() => {
    if (!map) return;
    let stopped = false;
    let last = '';
    let timer = 0;
    const load = async () => {
      if (stopped || map.getZoom() < STREET_ZOOM) return;
      const b = map.getBounds();
      const bbox = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()].map((n) => n.toFixed(3)).join(',');
      if (bbox === last) return;
      last = bbox;
      try {
        const res = await apiClient.get<{ zones: OutageZone[] }>('/geo/power-status', { params: { bbox } });
        const zones = ((res as { data?: { zones?: OutageZone[] } })?.data?.zones ?? []).map((z) => ({ lat: z.lat, lng: z.lng, radiusM: z.radiusM }));
        if (!stopped) {
          setToyOutages(map, zones);
          setLampOutages(map, zones);
        }
      } catch {
        /* keep what we have */
      }
    };
    const onMove = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void load(), 800);
    };
    map.on('moveend', onMove);
    void load();
    const every = window.setInterval(() => {
      last = '';
      void load();
    }, 3 * 60_000);
    return () => {
      stopped = true;
      map.off('moveend', onMove);
      window.clearTimeout(timer);
      window.clearInterval(every);
    };
  }, [map]);
}
