import Link from 'next/link';
import { isStripeCheckoutEnabled } from '@/lib/config/payments';
import { CGT_NOTE_TAX_YEAR, cgtDeadlineDates } from '@/lib/billing/cgtDeadlines';

/**
 * Professional upgrade note for CGT readers. Renders NOTHING unless card checkout is switched on
 * (NEXT_PUBLIC_STRIPE_ENABLED=true), like the other flag-gated monetisation pieces, so a visitor is never
 * sent to a plan they cannot buy. It states Revenue's two payment dates and what Professional includes
 * (the plan list on the subscription page). No statistics, testimonials or urgency claims.
 * Pass env only in tests.
 */
export function CgtProCta({
  taxYear = CGT_NOTE_TAX_YEAR,
  env,
}: {
  taxYear?: number;
  env?: Record<string, string | undefined>;
}) {
  if (!isStripeCheckoutEnabled(env)) return null;
  const due = cgtDeadlineDates(taxYear);
  return (
    <aside data-testid="cgt-pro-cta" className="card mt-10 text-sm leading-relaxed text-ink-muted">
      <h2 className="text-base font-semibold text-ink">Selling shares or crypto?</h2>
      <p className="mt-1">
        Revenue CGT payment dates are: by {due.janToNov} for disposals from 1 January to 30 November {taxYear}, and by{' '}
        {due.december} for disposals in December {taxYear}.
      </p>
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
