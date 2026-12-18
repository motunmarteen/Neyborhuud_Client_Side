import { preconnect } from 'react-dom';

/**
 * Map home head start: open the connection to the tile server early.
 * The tile worker used to be preloaded here too (M-16), but the map starts it as a module
 * worker, which cannot reuse a fetch preload, so phones downloaded it twice (found 2026-12-18).
 * Removed; the map fetches it once when it is actually drawn.
 */
export default function HuudLayout({ children }: { children: React.ReactNode }) {
  preconnect('https://tiles.openfreemap.org', { crossOrigin: 'anonymous' });
  return children;
}
