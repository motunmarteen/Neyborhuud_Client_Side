/**
 * Moving a phone off an old saved copy of the app (2026-12-18). On a weak network the app opens
 * the copy saved on the phone instead of waiting, so fixes could take days to arrive. After
 * opening, the app asks which version is live; if it is newer, the page reloads to it, but never
 * while someone is typing: then it waits until the app is next put away and opened again.
 */
export const BUILT_VERSION = process.env.NEXT_PUBLIC_BUILD_ID || '';
const TRIED = 'nh_stale_reload';

export type StaleDecision = 'none' | 'now' | 'later';

/** What to do, given the live version, whether the person has typed, and earlier tries. */
export function staleDecision(live: string, built: string, typed: boolean, triedFor: string | null): StaleDecision {
  if (!live || !built || live === built) return 'none';
  if (triedFor === live) return 'none'; // reloaded once for this version already: never loop
  return typed ? 'later' : 'now';
}

export function startStaleAppCheck(): void {
  if (typeof window === 'undefined' || !BUILT_VERSION) return;
  let typed = false;
  const onInput = () => {
    typed = true;
  };
  document.addEventListener('input', onInput, true);
  const reload = (live: string) => {
    try {
      sessionStorage.setItem(TRIED, live);
    } catch {
      /* private mode */
    }
    window.location.reload();
  };
  window.setTimeout(async () => {
    try {
      const r = await fetch(`/api/version?t=${Date.now()}`, { cache: 'no-store' });
      const live = String((await r.json())?.v || '');
      let tried: string | null = null;
      try {
        tried = sessionStorage.getItem(TRIED);
      } catch {
        /* private mode */
      }
      const what = staleDecision(live, BUILT_VERSION, typed, tried);
      if (what === 'now') reload(live);
      else if (what === 'later') {
        const onShow = () => {
          if (document.visibilityState === 'visible') reload(live);
        };
        document.addEventListener('visibilitychange', onShow);
      }
    } catch {
      /* offline: keep the saved copy */
    } finally {
      document.removeEventListener('input', onInput, true);
    }
  }, 1500);
}
