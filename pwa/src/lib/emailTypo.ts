/**
 * "Did you mean ada@gmail.com?" when joining (2026-12-17). An email typed wrongly at sign-up makes
 * an account whose owner can never log in with their real email or reset the password.
 */
const FIXES: Record<string, string> = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gamil.com': 'gmail.com',
  'gnail.com': 'gmail.com', 'gmaill.com': 'gmail.com', 'gmil.com': 'gmail.com', 'gmeil.com': 'gmail.com',
  'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.om': 'gmail.com',
  'gmail.comm': 'gmail.com', 'gmail.vom': 'gmail.com', 'gmail.ng': 'gmail.com', 'gmail.com.ng': 'gmail.com',
  'yaho.com': 'yahoo.com', 'yahho.com': 'yahoo.com', 'yhoo.com': 'yahoo.com', 'yahooo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com', 'yahoo.cm': 'yahoo.com', 'yahoo.co': 'yahoo.com',
  'hotmial.com': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'hotmail.co': 'hotmail.com',
  'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com', 'outlook.co': 'outlook.com',
  'iclod.com': 'icloud.com', 'icloud.con': 'icloud.com', 'icloud.co': 'icloud.com',
};

// Near-misses of these are caught even when not listed above (2026-12-19).
const COMMON = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'live.com', 'ymail.com', 'aol.com', 'protonmail.com', 'googlemail.com'];

/** Edit distance with a swap of two letters counted as one change (gmial -> gmail). */
function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

function nearCommon(domain: string): string | null {
  if (COMMON.includes(domain)) return null;
  if (!domain.includes('.')) {
    const byName = COMMON.find((c) => c.split('.')[0] === domain);
    if (byName) return byName; // "gmail" with no ".com"
  }
  let best: string | null = null;
  let bestD = Infinity;
  let tie = false;
  for (const c of COMMON) {
    const dist = editDistance(domain, c);
    if (dist < bestD) { best = c; bestD = dist; tie = false; } else if (dist === bestD) tie = true;
  }
  const allowed = domain.length >= 8 ? 2 : 1;
  return best && bestD <= allowed && !tie ? best : null;
}

/** The likely right address, or null when nothing looks wrong. */
export function suggestEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  const at = email.lastIndexOf('@');
  if (at < 1) return null;
  const domain = email.slice(at + 1);
  // Wait until the domain looks finished, so "gmail.c" mid-typing is not "corrected".
  const fix = FIXES[domain] ?? (domain.length >= 5 ? nearCommon(domain) : null);
  return fix && fix !== domain ? `${email.slice(0, at)}@${fix}` : null;
}

/**
 * One-tap endings under the email box (owner 2026-12-19): type "ada", tap "@gmail.com". Only real
 * addresses: Yahoo is yahoo.com or ymail.com ("yahoomail.com" is not a Yahoo address).
 */
export const EMAIL_DOMAINS = ['gmail.com', 'yahoo.com', 'icloud.com', 'outlook.com', 'hotmail.com', 'ymail.com'];

/** The endings to offer for what is typed so far (none once a full ending is there). */
export function emailDomainChoices(raw: string, opts: { needAt?: boolean } = {}): string[] {
  const s = raw.trim().toLowerCase();
  if (!s || /\s/.test(s)) return [];
  const at = s.indexOf('@');
  if (at === -1) return opts.needAt || s.length < 2 ? [] : EMAIL_DOMAINS;
  if (at < 1 || s.indexOf('@', at + 1) !== -1) return [];
  const typed = s.slice(at + 1);
  if (EMAIL_DOMAINS.includes(typed)) return [];
  return EMAIL_DOMAINS.filter((d) => d.startsWith(typed));
}

/** "ada" or "ada@gm" + "gmail.com" -> "ada@gmail.com". */
export function withDomain(raw: string, domain: string): string {
  const s = raw.trim().toLowerCase();
  const at = s.indexOf('@');
  return `${at === -1 ? s : s.slice(0, at)}@${domain}`;
}
