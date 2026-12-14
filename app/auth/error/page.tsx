import Link from 'next/link';

export const metadata = { title: 'Sign-in problem | MyIrishTax', robots: { index: false, follow: false } };

const MESSAGES: Record<string, string> = {
  OAuthAccountNotLinked: 'That email is already used by an account with a different sign-in method. Sign in the way you did before.',
  AccessDenied: 'Access was denied.',
  Configuration: 'Sign-in is not available right now.',
  Verification: 'That sign-in link is no longer valid.',
};

export default async function AuthErrorPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const message = (error && MESSAGES[error]) || 'Something went wrong while signing in. Please try again.';
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="font-serif text-2xl text-ink">Sign-in problem</h1>
      <p className="mt-3 text-sm text-ink-muted">{message}</p>
      <p className="mt-6 text-sm">
        <Link href="/auth/login" className="underline underline-offset-2">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
