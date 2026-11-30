/**
 * Which top bars are on screen. A page that draws its own TopNav registers here, and the app-wide
 * AutoTopNav steps aside, so a page can never show two bars (owner reported doubles on /ride and
 * /lost-found, 2026-11-30). The route list in shellRoutes.ts still decides the first paint.
 */

import { useSyncExternalStore } from 'react';

let pageBars = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function registerPageTopNav(): () => void {
  pageBars += 1;
  emit();
  return () => {
    pageBars = Math.max(0, pageBars - 1);
    emit();
  };
}

export function usePageTopNavShown(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => pageBars > 0,
    () => false,
  );
}
