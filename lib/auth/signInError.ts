/**
 * Friendly messages for sign-in errors that NextAuth puts in the login page URL (?error=...).
 *
 * A Google sign-in whose email already belongs to an email-and-password account is refused (no automatic linking).
 * NextAuth sends that case on to /auth/login?error=OAuthAccountNotLinked, not to /auth/error, so the login page
 * shows this message. Unknown codes show nothing, and the code itself is never displayed.
 */
const MESSAGES: Record<string, string> = {
  OAuthAccountNotLinked:
    'That email is already used by an account with a different sign-in method. Sign in with your email and password instead.',
};

export function signInErrorMessage(code: string | null | undefined): string | null {
  if (!code) return null;
  return Object.prototype.hasOwnProperty.call(MESSAGES, code) ? MESSAGES[code] : null;
}
