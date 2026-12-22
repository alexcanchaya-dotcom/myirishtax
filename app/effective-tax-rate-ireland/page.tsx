import Link from 'next/link';
import { PageHeader } from '@/components/PageHeader';
import { TrustStrip } from '@/components/TrustStrip';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { Faq, WebAppJsonLd } from '@/components/Faq';
import { SponsoredPartnerSlot } from '@/components/SponsoredPartnerSlot';
import { pageMeta } from '@/lib/pageMeta';
import { BUDGET_2027 } from '@/lib/config/taxYear2027';
import { CGT_BILL_STATUS } from '@/lib/capitalGainsTax';
import {
  calculateTaxInsightSnapshot,
  compareBudget2027Insight,
  VERIFIED_TAX_THRESHOLDS,
} from '@/lib/taxInsights';
import {
  buildTaxInsightsBreadcrumbJsonLd,
  buildTaxInsightsFaq,
} from '@/lib/taxInsightsFaq';
import { TaxInsightsClient } from './TaxInsightsClient';

const TITLE = 'Effective tax rate Ireland & Budget 2027 tax insights | MyIrishTax';
const DESCRIPTION =
  'Interactive Irish tax insights: see what Budget 2027 does to your take-home pay across €30k–€150k and compare your real effective tax rate (Income Tax + USC + PRSI) against your marginal rate. Estimate only, not tax advice.';

export const metadata = pageMeta({
  title: TITLE,
  description: DESCRIPTION,
  path: '/effective-tax-rate-ireland',
});

const REVENUE_BANDS =
  'https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/tax-relief-charts/index.aspx';

const h2 = 'text-xl font-semibold text-ink';
const link = 'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';
const eur = (n: number) => `€${Math.round(n).toLocaleString('en-IE')}`;
const pct = (n: number) => `${n.toFixed(1)}%`;

export default function EffectiveTaxRateIrelandPage() {
  const single45 = calculateTaxInsightSnapshot({ income: 45000, profile: 'single', taxYear: 2027 });
  const single80 = calculateTaxInsightSnapshot({ income: 80000, profile: 'single', taxYear: 2027 });
  const single100 = compareBudget2027Insight({ income: 100000, profile: 'single' });
  const faqItems = buildTaxInsightsFaq();
  const breadcrumbJsonLd = buildTaxInsightsBreadcrumbJsonLd();

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="Irish tax insights: Budget 2027 impact & effective tax rate">
        <TrustStrip
          kind="guide"
          sources={[
            { label: 'Revenue', href: REVENUE_BANDS },
            ...(BUDGET_2027.sources.taxPolicyChanges
              ? [{ label: 'Budget 2027 (gov.ie)', href: BUDGET_2027.sources.taxPolicyChanges }]
              : []),
            ...(BUDGET_2027.sources.financeBill
              ? [{ label: 'Finance (No. 2) Bill 2026', href: BUDGET_2027.sources.financeBill }]
              : []),
          ]}
        />
        <p>
          Headline tax bands tell you the top rate on your last euro, not the share of your salary you actually pay.
          Explore what Budget 2027 changes in euros across Irish salary levels and see how your combined effective
          tax rate (Income Tax + USC + PRSI) compares with your marginal rate.
        </p>
      </PageHeader>

      <TaxInsightsClient />

      <div className="mt-12 space-y-10 text-base leading-relaxed text-ink-muted">
        <section>
          <h2 className={h2}>Key everyday Irish tax takeaways</h2>
          <ul className="mt-4 list-disc space-y-3 pl-5">
            <li>
              <strong className="text-ink">
                Your effective tax rate is much lower than your 40% or 52%+ marginal rate:
              </strong>{' '}
              Personal and employee tax credits shelter the bottom slice of your pay, and the first{' '}
              {eur(VERIFIED_TAX_THRESHOLDS.singleBand2027)} (single, 2027) is taxed at 20%, not 40%. A single PAYE
              worker on €80,000 in 2027 faces a {pct(single80.marginalRatePct)} marginal rate on extra pay, yet pays an
              effective rate of {pct(single80.effectiveRatePct)} across their entire salary.
            </li>
            <li>
              <strong className="text-ink">
                Where the 40% Income Tax band and ~52% combined rate kick in:
              </strong>{' '}
              For a single earner, the 40% Income Tax band moves from{' '}
              {eur(VERIFIED_TAX_THRESHOLDS.singleBand2026)} in 2026 to{' '}
              {eur(VERIFIED_TAX_THRESHOLDS.singleBand2027)} in 2027 (and from{' '}
              {eur(VERIFIED_TAX_THRESHOLDS.marriedOneBand2026)} to{' '}
              {eur(VERIFIED_TAX_THRESHOLDS.marriedOneBand2027)} for a married one-earner couple). Once pay exceeds{' '}
              {eur(VERIFIED_TAX_THRESHOLDS.uscTopBandStart)}, USC jumps from 3% to 8%, pushing the combined marginal
              rate above 52% when Class A PRSI is included.
            </li>
            <li>
              <strong className="text-ink">How USC and PRSI share of your tax bill changes with income:</strong>{' '}
              At €45,000 (single, 2027), Income Tax is {pct(single45.incomeTaxPct)} of gross pay while USC (
              {pct(single45.uscPct)}) and PRSI ({pct(single45.prsiPct)}) make up nearly half of the tax bill. By
              €100,000, progressive Income Tax dominates ({pct(single100.y2027.incomeTaxPct)} of gross), while PRSI
              stays a flat percentage ({pct(single100.y2027.prsiPct)}).
            </li>
            <li>
              <strong className="text-ink">Why Budget 2027 still leaves higher earners better off despite PRSI:</strong>{' '}
              Even with Class A PRSI rising from 4.35% to 4.5% on 1 October 2027 under the Social Welfare
              (Miscellaneous Provisions) Act 2024, the €2,500 wider 20% band, +€125 personal and employee credits, and
              wider 2% USC band leave a single earner on €100,000 about{' '}
              {eur(single100.takeHomeDiffAnnual)} better off over the full year in 2027.
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-line bg-paper p-5">
          <h2 className="text-base font-semibold text-ink">
            Legislative status: Finance (No. 2) Bill 2026
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Budget 2027 figures on this page match the Department of Finance Budget 2027 Tax Policy Changes and
            sections 3–4 of the{' '}
            {BUDGET_2027.sources.financeBill ? (
              <a
                href={BUDGET_2027.sources.financeBill}
                className={link}
                rel="noopener noreferrer"
              >
                Finance (No. 2) Bill 2026
              </a>
            ) : (
              'Finance (No. 2) Bill 2026'
            )}
            . Status last checked {CGT_BILL_STATUS.checkedOn}: {CGT_BILL_STATUS.summary} Until signed into law by the
            President, 2027 Income Tax and USC changes remain provisional.
          </p>
        </section>

        <section>
          <h2 className={h2}>Explore related Irish tax calculators</h2>
          <p className="mt-2 text-sm">
            Want to model pension contributions, Rent Tax Credit, a pay rise, or investment taxes? Jump straight to:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">
            <li>
              <Link href="/" className={link}>
                Irish take-home pay calculator (2026 &amp; 2027)
              </Link>{' '}
              — full PAYE, USC, PRSI, pension relief and tax credits breakdown.
            </li>
            <li>
              <Link href="/budget-2027" className={link}>
                Budget 2027 calculator
              </Link>{' '}
              — full summary of Budget 2027 changes including Rent Tax Credit and single-parent profiles.
            </li>
            <li>
              <Link href="/marginal-tax-rate-ireland" className={link}>
                Marginal tax rate Ireland
              </Link>{' '}
              — why a €1,000 pay rise adds less than half to take-home pay above €70,044.
            </li>
            <li>
              <Link href="/exit-tax-ireland" className={link}>
                Irish ETF &amp; fund exit tax guide
              </Link>{' '}
              — how the 38% exit tax rate and 8-year deemed disposal work on funds.
            </li>
            <li>
              <Link href="/capital-gains-tax-calculator" className={link}>
                Capital Gains Tax calculator
              </Link>{' '}
              — estimate Irish CGT, the €1,270 annual exemption and payment deadlines.
            </li>
          </ul>
        </section>
      </div>

      <SponsoredPartnerSlot slot="pension-avc" className="mt-8" />

      <Faq items={faqItems} />


      <p className="mt-8 text-sm text-ink-muted">Estimate only, not tax advice.</p>
      <TaxDisclaimer className="mt-2" />

      <WebAppJsonLd
        name="Irish Tax Insights: Budget 2027 & Effective Tax Rate"
        path="/effective-tax-rate-ireland"
        description={DESCRIPTION}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\u003c'),
        }}
      />
    </main>
  );
}
