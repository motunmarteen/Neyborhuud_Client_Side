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

/** Pages a visitor may open without signing in. */
/** /desk: links we text to security desks, who usually have no account (owner 2026-11-27). */
// First aid is open to everyone, signed in or not: a bystander may need it right now (2026-11-30).
export const VISITOR_ROUTES = ['/huud', '/alert', '/marketplace', '/desk', '/safety/first-aid', '/ride', '/safety/panic-pin/enter'];
/** Inside a visitor route, these still need an account. */
export const MEMBER_ONLY_ROUTES = ['/marketplace/create', '/marketplace/my-deals', '/marketplace/my-listings'];
