/**
 * The country of this connection, from our own /api/where (Vercel knows it). Sent to the API as
 * X-NH-Country (diaspora mode, 2026-12-03). Asked once per visit; a quick answer or none at all.
 */

const KEY = 'nh_net_country';
let value: string | null | undefined;
let pending: Promise<string | null> | null = null;

export function netCountry(): string | null {
  if (value !== undefined) return value;
  if (typeof window === 'undefined') return null;
  try {
    const saved = sessionStorage.getItem(KEY);
    if (saved) value = saved === '-' ? null : saved;
  } catch {
    /* private mode */
  }
  return value ?? null;
}

export function loadNetCountry(): Promise<string | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (value !== undefined || netCountry()) return Promise.resolve(value ?? null);
  if (!pending) {
    pending = fetch('/api/where', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { country: null }))
      .then((j: { country?: string | null }) => {
        value = j?.country && /^[A-Z]{2}$/.test(j.country) ? j.country : null;
        try {
          sessionStorage.setItem(KEY, value ?? '-');
        } catch {
          /* private mode */
        }
        return value;
      })
      .catch(() => null);
  }
  return pending;
}
