/**
 * Visitors (not signed in) on the map home (owner, 2026-10-17: "let them see the map").
 * A shared link may carry the sharer's invite code (?ref=); it is kept for this visit so
 * "Join free" still credits them.
 */
const REF_KEY = 'nh_visit_ref';

export function rememberRef(ref: string | null) {
  if (!ref) return;
  try {
    sessionStorage.setItem(REF_KEY, ref.slice(0, 40));
  } catch {
    /* private mode */
  }
}

/** Joining happens on the live map (owner 2026-10-18): /huud opens the join sheet. */
export function signupHref(): string {
  try {
    const ref = sessionStorage.getItem(REF_KEY);
    return ref ? `/huud?join=1&ref=${encodeURIComponent(ref)}` : '/huud?join=1';
  } catch {
    return '/huud?join=1';
  }
}

/** The invite code kept for this visit, if any. */
export function storedRef(): string | null {
  try {
    return sessionStorage.getItem(REF_KEY);
  } catch {
    return null;
  }
}

/** The map home listens for this and opens the join sheet at once. */
export const OPEN_JOIN_EVENT = 'nh:open-join';

/**
 * "Join free" on the map home opens the sheet the moment it is tapped (owner 2026-12-09: the
 * first tap seemed dead). A plain link to /huud?join=1 first waited for the server to answer,
 * which on a weak network took seconds with nothing on screen. Elsewhere the link still works.
 */
export function onJoinClick(e: { preventDefault: () => void; button?: number; metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean; altKey?: boolean; defaultPrevented?: boolean }) {
  if (e.defaultPrevented || (e.button ?? 0) !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (typeof window === 'undefined' || window.location.pathname !== '/huud') return;
  e.preventDefault();
  window.dispatchEvent(new Event(OPEN_JOIN_EVENT));
}

/** Pages a visitor may open without signing in. */
/** /desk: links we text to security desks, who usually have no account (owner 2026-11-27). */
// First aid is open to everyone, signed in or not: a bystander may need it right now (2026-11-30).
export const VISITOR_ROUTES = ['/huud', '/alert', '/marketplace', '/desk', '/safety/first-aid', '/ride', '/safety/panic-pin/enter'];
/** Inside a visitor route, these still need an account. */
export const MEMBER_ONLY_ROUTES = ['/marketplace/create', '/marketplace/my-deals', '/marketplace/my-listings'];
