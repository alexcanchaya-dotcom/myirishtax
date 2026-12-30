import Link from 'next/link';
import { BUDGET_2027 } from '@/lib/config/taxYear2027';
import { isTaxYearAvailable } from '@/lib/config/taxYearConfig';

/**
 * new version — 2027 PAYE / USC / PRSI tax-year notice (draft, not mounted yet).
 *
 * Compact, accessible banner for the January 2027 PAYE season. It renders only when the
 * Budget 2027 figures are confirmed AND the 2027 tax year exists in the engine's rate book,
 * so it can never claim 2027 rates that the calculators do not have.
 *
 * Not mounted in this draft: app/layout.tsx is touched by parked draft PR #145, so mounting
 * here would break the strict 0-file-overlap rule. Mount point after #145 is merged:
 *   app/layout.tsx — import { TaxYear2027Banner } from '@/components/TaxYear2027Banner-new-version';
 *   app/layout.tsx — directly after <NavBar />: <TaxYear2027Banner />
 */
export const TAX_YEAR_2027_BANNER_LABEL = '2027 Irish tax year notice';

export function TaxYear2027Banner() {
  if (BUDGET_2027.status !== 'confirmed' || !isTaxYearAvailable(2027)) return null;
  const start = BUDGET_2027.startDate ?? '1 January 2027';
  return (
    <section
      role="region"
      aria-label={TAX_YEAR_2027_BANNER_LABEL}
      data-testid="tax-year-2027-banner"
      className="border-b border-brand-200 bg-brand-50 text-ink"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-2 text-sm leading-snug sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
        <p>
          <strong className="font-semibold text-brand-700">2027 tax year:</strong>{' '}
          2027 Irish PAYE, USC and PRSI rates (Budget 2027 / Finance (No. 2) Act 2026, effective {start}) are
          available in the take-home pay calculator. Pick &ldquo;2027 tax year&rdquo; in the Tax year list.
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-1 whitespace-nowrap">
          <Link
            href="/budget-2027"
            className="font-semibold text-brand-700 underline decoration-brand-200 underline-offset-2 hover:text-brand-800"
          >
            Budget 2027 changes
          </Link>
          <Link
            href="/effective-tax-rate-ireland"
            className="font-semibold text-brand-700 underline decoration-brand-200 underline-offset-2 hover:text-brand-800"
          >
            2027 effective tax rate
          </Link>
        </p>
      </div>
    </section>
  );
}

export default TaxYear2027Banner;
