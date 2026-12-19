/**
 * Who gets the blue verified tick (owner 2026-12-11: "I only want drlaja and Marteen Motun Mubaraq
 * to have the verified icon").
 *
 * Matched by username, never by display name: anyone can call themselves anything, but a username
 * belongs to one account. Add a name here (lower case) to give someone the tick. Extra names can
 * also come from NEXT_PUBLIC_VERIFIED_USERNAMES (comma separated) without a code change.
 *
 * This is only the tick people see. It does not change what an account can do (that is
 * User.isVerified on the server, which is a different thing).
 */
// drlaja's @name is now drlaja471 (2026-12-19); both kept so the tick follows either.
const VERIFIED_USERNAMES = ['drlaja', 'drlaja471', 'motunmarteen'];

const extra = (process.env.NEXT_PUBLIC_VERIFIED_USERNAMES ?? '')
  .split(',')
  .map((s) => s.trim().replace(/^@/, '').toLowerCase())
  .filter(Boolean);

const VERIFIED = new Set([...VERIFIED_USERNAMES, ...extra]);

export function hasVerifiedTick(username?: string | null): boolean {
  if (!username) return false;
  return VERIFIED.has(String(username).trim().replace(/^@/, '').toLowerCase());
}
