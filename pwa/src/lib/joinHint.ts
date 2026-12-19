/**
 * The line under "Join free": what is still missing, in the order of the form. Whenever Join is
 * grey there MUST be a reason here (2026-12-17: a missing surname left it grey with no word why).
 */
export type JoinHintInput = {
  surname: string;
  first: string;
  email: { status: string; deliverable?: boolean; errorMessage?: string | null };
  username: { status: string; errorMessage: string | null };
  password: { ok: boolean; message?: string | null };
  agree: boolean;
};

export function joinHint(f: JoinHintInput): string | null {
  if (f.surname.trim().length < 2) return 'Enter your surname';
  if (f.first.trim().length < 2) return 'Enter your first name';
  if (f.email.deliverable === false) return f.email.errorMessage || "This email can't receive messages.";
  if (f.email.status === 'taken') return 'That email already has an account.';
  if (f.email.status === 'checking') return 'Checking your email…';
  if (f.email.status !== 'valid') return 'Enter your email, like you@example.com';
  if (!f.password.ok) return f.password.message || 'Make a stronger password';
  if (f.username.status === 'checking') return 'Checking your @name…';
  if (f.username.status !== 'valid') return f.username.errorMessage || 'Pick another @name';
  if (!f.agree) return 'Agree to the rules to join';
  return null;
}
