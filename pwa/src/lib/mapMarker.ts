import type * as maplibregl from 'maplibre-gl';

/**
 * Map markers without importing the map library (2026-12-18).
 * The map hooks (pins, pulses, champions, adverts, lenses, my pins) used to import all of
 * maplibre-gl just to make markers. That put the 1 MB map library in the first download of the
 * map page, even for people who only came to join on weak data. The library is registered here
 * by ensureMaplibreWorker(), which every map calls before it is drawn; the hooks only make
 * markers once a map exists, so it is always ready by then.
 */
let MarkerClass: typeof maplibregl.Marker | null = null;

export function registerMaplibre(lib: typeof maplibregl): void {
  MarkerClass = lib.Marker;
}

export function newMarker(options?: maplibregl.MarkerOptions): maplibregl.Marker {
  if (!MarkerClass) throw new Error('Map library not loaded yet: call ensureMaplibreWorker() before drawing a map.');
  return new MarkerClass(options);
}
