import Link from 'next/link';
import { buildBudgetTable } from '@/lib/budget/budgetTable';
import { calculateTaxInsightSnapshot } from '@/lib/taxInsights';

const h3 = 'mt-6 text-lg font-semibold text-ink';
const link = 'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';
const euro = (n: number) => `€${Math.round(n).toLocaleString('en-IE')}`;
const pct1 = (n: number) => `${n.toFixed(1)}%`;

/**
 * Article 2 of the January 2027 PAYE drafts (new version): extra copy for "What changed" on /budget-2027.
 * The band, credit, USC, PRSI and other-change lists are already on the page above, so this adds only
 * what the page did not have: the Act sentence, a euros table of effective and marginal rates, and the
 * Investment Account note. Figures come from the same calculator functions as the rest of the site.
 */
export function Budget2027PayeChanges() {
  const rows = buildBudgetTable(2026, 2027).single.map((r) => {
    const s = calculateTaxInsightSnapshot({ profile: 'single', income: r.income, taxYear: 2027 });
    return { income: r.income, diffYear: r.diffYear, effective: s.effectiveRatePct, marginal: s.marginalRatePct };
  });
  const eighty = rows.find((r) => r.income === 80000);

  return (
    <div data-testid="budget-2027-paye-changes">
      <p className="mt-4">
        These changes are set out in the Finance (No. 2) Act 2026 (No. 46 of 2026), signed on 22 December 2026
        according to president.ie.
      </p>

      <h3 className={h3}>What it means in euros</h3>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line text-ink">
              <th className="py-2 pr-4 font-semibold">Single PAYE, gross</th>
              <th className="py-2 pr-4 font-semibold">2027 change a year</th>
              <th className="py-2 pr-4 font-semibold">2027 effective rate</th>
              <th className="py-2 font-semibold">2027 marginal rate</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.income} className="border-b border-line last:border-0">
                <td className="py-2 pr-4">{euro(r.income)}</td>
                <td className="py-2 pr-4 font-medium text-ink">+{euro(r.diffYear)}</td>
                <td className="py-2 pr-4">{pct1(r.effective)}</td>
                <td className="py-2">{pct1(r.marginal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3">
        Your effective rate (income tax, USC and PRSI as a share of all your pay) is lower than your marginal rate
        (the tax on your next euro).
        {eighty
          ? ` A single PAYE worker on €80,000 in 2027 has a ${pct1(eighty.marginal)} marginal rate on extra pay but an effective rate of ${pct1(eighty.effective)}.`
          : ''}{' '}
        See the{' '}
        <Link href="/effective-tax-rate-ireland" className={link}>
          effective tax rate page
        </Link>
        .
      </p>

      <h3 className={h3}>Savings and investments</h3>
      <p className="mt-3">
        Ireland&apos;s new Investment Account (Irish ISA / Savings and Investment Account) is provided for in the Act.
        It is not open yet: it is due to launch on 1 July 2027, with a €12,000 yearly contribution limit and no
        investment account tax on the value up to €50,000. See the{' '}
        <Link href="/savings-and-investment-account-ireland" className={link}>
          Investment Account guide
        </Link>
        .
      </p>
    </div>
  );
}
