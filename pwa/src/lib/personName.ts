/**
 * How a person's name is shown everywhere (owner 2026-12-11): Surname, then Middle name (other name),
 * then First name, each word capitalised. firstName "mUbaraq", middleName "motun", lastName "marteen"
 * gives "Marteen Motun Mubaraq". Returns "" when there is no name, so callers can fall back.
 * Same rule as the server's utils/personName.ts.
 */
type Named = { firstName?: unknown; middleName?: unknown; lastName?: unknown } | null | undefined;

const word = (w: string) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : '');
export const capitaliseName = (s: unknown): string =>
  String(s ?? '')
    .trim()
    .split(/\s+/)
    .map((part) => part.split('-').map(word).join('-'))
    .join(' ')
    .trim();

export function personName(p: Named): string {
  if (!p) return '';
  return [p.lastName, p.middleName, p.firstName].map(capitaliseName).filter(Boolean).join(' ');
}
