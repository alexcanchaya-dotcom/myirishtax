import Link from 'next/link';
import { isStripeCheckoutEnabled } from '@/lib/config/payments';
import { CgtDeadlineNote } from '@/components/paywall/CgtDeadlineNote';

/**
 * Professional upgrade note for CGT readers. Renders NOTHING unless card checkout is switched on
 * (NEXT_PUBLIC_STRIPE_ENABLED=true), like the other flag-gated monetisation pieces, so a visitor is never
 * sent to a plan they cannot buy. It states the Revenue payment date that applies today (see
 * lib/billing/cgtDeadlines.ts) and what Professional includes (the plan list on the subscription page).
 * No statistics, testimonials or urgency claims.
 * Pass env and now only in tests.
 */
export function CgtProCta({
  env,
  now,
}: {
  env?: Record<string, string | undefined>;
  now?: Date | string | number;
}) {
  if (!isStripeCheckoutEnabled(env)) return null;
  return (
    <aside data-testid="cgt-pro-cta" className="card mt-10 text-sm leading-relaxed text-ink-muted">
      <h2 className="text-base font-semibold text-ink">Selling shares or crypto?</h2>
      <CgtDeadlineNote now={now} />
      <p className="mt-1">
        The Professional plan includes CSV transaction imports and a portfolio view that works out CGT by disposal date.
        Estimate only, not tax advice.
      </p>
      <p className="mt-2">
        <Link
          href="/dashboard/subscription"
          className="font-medium text-ink underline underline-offset-2 hover:text-brand-700"
        >
          See the plans
        </Link>
      </p>
    </aside>
  );
}
