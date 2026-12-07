/**
 * When a piece of the app fails to download (weak network, or the page was open across a new
 * release so the old piece is gone), the screen used to fall to "Something went wrong" and
 * "Try again" reused the same failed download, so people could not join (owner 2026-12-07).
 * A fresh load fetches the pieces again, so we reload once, never in a loop.
 */
const KEY = 'nh_chunk_reload_at';
const PATTERN = /ChunkLoadError|Loading chunk [\w-]+ failed|Loading CSS chunk|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i;

export function isChunkError(err: unknown): boolean {
  if (!err) return false;
  const e = err as { name?: string; message?: string };
  return PATTERN.test(`${e.name ?? ''} ${e.message ?? String(err)}`);
}

/** Reloads the page once; a second failure within a minute shows the normal error screen. */
export function reloadOnceForChunkError(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 60_000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    /* storage blocked: still try once */
  }
  window.location.reload();
  return true;
}

/** Catches failures that never reach an error screen (e.g. a sheet loaded on demand). */
export function watchForChunkErrors(): () => void {
  const onError = (ev: ErrorEvent) => {
    if (isChunkError(ev.error ?? ev.message)) reloadOnceForChunkError();
  };
  const onRejection = (ev: PromiseRejectionEvent) => {
    if (isChunkError(ev.reason)) reloadOnceForChunkError();
  };
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  return () => {
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onRejection);
  };
}
