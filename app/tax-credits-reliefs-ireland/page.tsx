import Link from 'next/link';
import { PageHeader } from '@/components/PageHeader';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { TrustStrip } from '@/components/TrustStrip';
import { Faq } from '@/components/Faq';
import { pageMeta } from '@/lib/pageMeta';
import { TAX_CREDITS_RELIEFS_FAQ } from '@/lib/taxCreditsReliefsFaq-new-version';

// New index guide (new version) from the January 2027 PAYE drafts, article 3.
// The URL /tax-credits-reliefs-ireland has not been approved by the owner yet.
export const metadata = pageMeta({
  title: 'Irish tax credits and reliefs to check for 2026 and 2027 | MyIrishTax',
  description:
    'Tax credits and reliefs Irish PAYE workers often miss: rent tax credit, small benefit exemption, personal and employee credits, and Rent-a-Room relief. Not advice.',
  path: '/tax-credits-reliefs-ireland',
});

const h2 = 'text-xl font-semibold text-ink';
const link = 'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';

const SOURCES = [
  {
    label: 'Revenue: Rent Tax Credit, how much can you claim?',
    href: 'https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/land-and-property/rent-credit/how-much-claim.aspx',
    note: 'relief at 20%, income tax only. This page still shows €1,000 / €2,000 for 2024 to 2028; the 2027 and 2028 figures below are from the Finance (No. 2) Act 2026.',
  },
  {
    label: 'Revenue: PAYE Income Tax Return',
    href: 'https://www.revenue.ie/en/jobs-and-pensions/end-of-year-process/paye-income-tax-return.aspx',
    note: '"Income Tax Return submissions must be made within four years after the end of the tax year to which the return relates."',
  },
  {
    label: 'Revenue: Small Benefit Exemption',
    href: 'https://www.revenue.ie/en/employing-people/benefit-in-kind-for-employers/valuation-of-benefits/small-benefit-exemption.aspx',
    note: '',
  },
  {
    label: 'Revenue: Rent-a-Room Relief',
    href: 'https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/land-and-property/rent-a-room-relief/index.aspx',
    note: '',
  },
  {
    label: 'Finance (No. 2) Act 2026 (No. 46 of 2026), enacted text (Oireachtas)',
    href: 'https://data.oireachtas.ie/ie/oireachtas/act/2026/46/eng/enacted/a4626.pdf',
    note: 'sections 3 and 4.',
  },
  {
    label: 'president.ie: 2026 legislation',
    href: 'https://president.ie/en/the-president/2026-legislation',
    note: 'Finance (No. 2) Act 2026 (No. 46 of 2026), signed 22 December 2026.',
  },
];

export default function TaxCreditsReliefsIrelandPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="Irish tax credits and reliefs to check for 2026 and 2027">
        <TrustStrip kind="guide" sources={[{ label: 'Revenue', href: SOURCES[0].href }]} />
        <p>A quick list of credits and reliefs worth checking at the start of 2027, with links to the guide for each one.</p>
      </PageHeader>

      <div className="space-y-10 text-base leading-relaxed text-ink-muted">
        <section>
          <h2 className={h2}>Rent tax credit</h2>
          <p className="mt-3">
            The credit is 20% of the rent you paid in the year, up to €1,000 a year for 2024 to 2026, or €2,000 for a
            jointly assessed couple. For 2022 and 2023 it was up to €500 (€1,000 for a couple). For 2027 and 2028 it is
            up to €1,150 (€2,300 for a couple taxed jointly), as set out in the Finance (No. 2) Act 2026. It only
            reduces income tax, not USC or PRSI. You claim it in Revenue myAccount.{' '}
            <strong className="text-ink">The deadline for a 2022 claim is 31 December 2026</strong>, because a return
            must be made within four years after the end of the tax year. From 1 January 2027, 2022 can no longer be
            claimed. See the{' '}
            <Link href="/rent-tax-credit" className={link}>
              rent tax credit guide
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className={h2}>Personal and employee tax credits</h2>
          <p className="mt-3">
            For 2027 the personal tax credit rises from €2,000 to €2,125 and the employee (PAYE) tax credit from €2,000
            to €2,125. The home carer credit rises from €1,950 to €2,050. The Single Person Child Carer Credit stays at
            €1,900. See{' '}
            <Link href="/budget-2027" className={link}>
              Budget 2027
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className={h2}>Small benefit exemption</h2>
          <p className="mt-3">
            In 2026 your employer can give you up to 5 non-cash gifts or vouchers a year, worth up to €1,500 in total,
            with no income tax, USC or PRSI. Budget 2027 did not change these limits, which run to the end of 2029.
            Unused amounts do not carry over to the next year. A benefit that takes you over €1,500 is taxed in full.
            See the{' '}
            <Link href="/small-benefit-exemption" className={link}>
              small benefit exemption guide
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className={h2}>Rent-a-Room relief</h2>
          <p className="mt-3">
            If you let a room in your home and the gross income is €14,000 or less in 2026, you pay no income tax, USC
            or PRSI on it. Go over the limit and the whole amount is taxed. The limit rises to €16,000 from 1 January
            2027. You still declare the income. See the{' '}
            <Link href="/rent-a-room-relief" className={link}>
              Rent-a-Room checker
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className={h2}>Past years</h2>
          <p className="mt-3">
            If you missed a credit, you can claim it back for up to 4 years. A return must be made within four years
            after the end of the tax year. During 2026, the past years you can still review are 2022 to 2025. During
            2027, they are 2023 to 2026. See the{' '}
            <Link href="/paye-refund-check" className={link}>
              PAYE refund check
            </Link>
            .
          </p>
        </section>

        <Faq items={TAX_CREDITS_RELIEFS_FAQ} />

        <TaxDisclaimer />

        <section>
          <h2 className={h2}>Sources (checked 29 Dec 2026)</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
            {SOURCES.map((s) => (
              <li key={s.href}>
                <a href={s.href} className={link} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
                {s.note ? <> {s.note}</> : null}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
