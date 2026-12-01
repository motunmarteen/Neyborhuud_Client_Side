'use client';

/**
 * "Before you go" map (Ride Shield part 5): your route in green, slow stretches as red dots, neighbours'
 * reports as warning markers, and at night the safer route as a dashed line.
 */

import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { HUUD_MAP_STYLE } from '@/lib/huudMapStyle';
import { ensureMaplibreWorker } from '@/lib/maplibreWorker';

type P = { lat: number; lng: number };

/** Start the credit line folded into its "i" button; tapping toggles it (see globals.css). */
function foldAttribution(map: maplibregl.Map) {
  const el = map.getContainer().querySelector('.maplibregl-ctrl-attrib') as HTMLElement | null;
  if (!el) return;
  el.classList.remove('maplibregl-compact-show');
  el.removeAttribute('open');
  el.addEventListener('click', () => el.classList.toggle('nh-attrib-open'));
}

export default function RouteMap({
  points,
  slow,
  reports,
  safer,
}: {
  points: P[];
  slow: { at: P; delayS: number }[];
  reports: { at: P; title: string }[];
  safer?: P[] | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!box.current || points.length < 2) return;
    ensureMaplibreWorker();
    const map = new maplibregl.Map({
      container: box.current,
      style: HUUD_MAP_STYLE,
      center: [points[0].lng, points[0].lat],
      zoom: 11,
      attributionControl: false,
    });
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');
    mapRef.current = map;
    const line = (pts: P[]) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: pts.map((p) => [p.lng, p.lat]) } });
    const dots = (items: { at: P }[]) => ({
      type: 'FeatureCollection' as const,
      features: items.map((i) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'Point' as const, coordinates: [i.at.lng, i.at.lat] } })),
    });

    map.on('load', () => {
      foldAttribution(map);
      if (safer && safer.length > 1) {
        map.addSource('safer', { type: 'geojson', data: line(safer) });
        map.addLayer({ id: 'safer', type: 'line', source: 'safer', paint: { 'line-color': '#1F7A4D', 'line-width': 4, 'line-opacity': 0.8, 'line-dasharray': [2, 2] } });
      }
      map.addSource('route', { type: 'geojson', data: line(points) });
      map.addLayer({ id: 'route-casing', type: 'line', source: 'route', paint: { 'line-color': '#ffffff', 'line-width': 8 } });
      map.addLayer({ id: 'route', type: 'line', source: 'route', paint: { 'line-color': '#00B82E', 'line-width': 5 } });
      map.addSource('slow', { type: 'geojson', data: dots(slow) });
      map.addLayer({ id: 'slow', type: 'circle', source: 'slow', paint: { 'circle-radius': 7, 'circle-color': '#E5484D', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
      map.addSource('reports', { type: 'geojson', data: dots(reports) });
      map.addLayer({ id: 'reports', type: 'circle', source: 'reports', paint: { 'circle-radius': 8, 'circle-color': '#E8A33D', 'circle-stroke-color': '#1D2433', 'circle-stroke-width': 2 } });
      const all = [...points, ...(safer ?? [])];
      const b = new maplibregl.LngLatBounds([all[0].lng, all[0].lat], [all[0].lng, all[0].lat]);
      for (const p of all) b.extend([p.lng, p.lat]);
      map.fitBounds(b, { padding: 30, duration: 0 });
    });
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [points, slow, reports, safer]);

  return <div ref={box} className="h-64 w-full overflow-hidden rounded-2xl" role="img" aria-label="Your route on the map" />;
}
