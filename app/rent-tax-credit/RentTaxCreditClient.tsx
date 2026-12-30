'use client';

import { useState, useMemo, useSyncExternalStore } from 'react';
import { CalculatorInput } from '@/components/CalculatorInput';
import { SelectField } from '@/components/SelectField';
import { Home, Info, CheckCircle, Calendar, ArrowRight } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { HowToClaimSection } from '@/components/rent/HowToClaimSection';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import { TrustStrip } from '@/components/TrustStrip';
import Link from 'next/link';
import { Faq, WebAppJsonLd } from '@/components/Faq';
import {
  RENT_CREDIT_2027_FAQ as RENT_CREDIT_FAQ,
  RENT_CREDIT_2027_APP as RENT_CREDIT_APP,
  RENT_CREDIT_2027_SOURCE,
} from '@/lib/rentCredit2027-new-version';
import {
  irishCalendarDay,
  canClaim2022On,
  unclaimedTotalYears,
  unclaimedBreakdownYears,
} from '@/lib/rentClaimWindow2022-new-version';

// ─── Rent Tax Credit rates ────────────────────────────────────────────────
type FilingStatus = 'single' | 'jointly';

interface RentCreditConfig {
  single: number;
  jointly: number;
}

const RENT_CREDIT_RATES: Record<number, RentCreditConfig> = {
  2022: { single: 500, jointly: 1000 },
  2023: { single: 500, jointly: 1000 },
  2024: { single: 1000, jointly: 2000 },
  2025: { single: 1000, jointly: 2000 },
  2026: { single: 1000, jointly: 2000 },
  2027: { single: 1150, jointly: 2300 },
};

// Years shown in the "Unclaimed credits across all years" breakdown.
const TAX_YEARS = [2022, 2023, 2024, 2025, 2026];
const SELECTABLE_TAX_YEARS = [...TAX_YEARS, 2027];

// The Irish day does not change while the page is open in a way we track; read it once on the client.
const subscribeToNothing = () => () => {};
const clientIrishDay = (): string | null => irishCalendarDay();
const serverIrishDay = (): string | null => null;

// ─── Calculator logic ─────────────────────────────────────────────────────
export function calcRentCredit(
  annualRent: number,
  taxYear: number,
  filingStatus: FilingStatus,
): {
  twentyPercent: number;
  maxCredit: number;
  creditClaimed: number;
} {
  const rates = RENT_CREDIT_RATES[taxYear] ?? RENT_CREDIT_RATES[2026];
  const maxCredit = filingStatus === 'jointly' ? rates.jointly : rates.single;
  // Based on the rent this person pays. In a house share each tenant (or couple) claims only on their own share.
  const twentyPercent = Math.round(annualRent * 0.2);
  const creditClaimed = Math.min(twentyPercent, maxCredit);
  return { twentyPercent, maxCredit, creditClaimed };
}

function calcAllYearsTotal(
  annualRent: number,
  filingStatus: FilingStatus,
  years: number[],
): number {
  return years.reduce((sum, year) => {
    const { creditClaimed } = calcRentCredit(annualRent, year, filingStatus);
    return sum + creditClaimed;
  }, 0);
}

// ─── Component ──────────────────────────────────────────────────────────────────
export default function RentTaxCreditPage() {
  const [annualRent, setAnnualRent] = useState<number>(18000);
  const [taxYear, setTaxYear] = useState<number>(2026);
  const [filingStatus, setFilingStatus] = useState<FilingStatus>('single');
  // Irish day, read in the browser only. null on the server and on first paint, so statically
  // rendered HTML never freezes the build date; until it is known the copy is true on both sides
  // of the 2022 deadline.
  const irishDay = useSyncExternalStore(subscribeToNothing, clientIrishDay, serverIrishDay);
  const claim2022Open = canClaim2022On(irishDay);
  const totalYears = useMemo(() => unclaimedTotalYears(claim2022Open), [claim2022Open]);
  const breakdownYears = unclaimedBreakdownYears(claim2022Open);
  const selected2022Closed = taxYear === 2022 && claim2022Open === false;

  const result = useMemo(
    () => calcRentCredit(annualRent, taxYear, filingStatus),
    [annualRent, taxYear, filingStatus],
  );

  const allYearsTotal = useMemo(
    () => calcAllYearsTotal(annualRent, filingStatus, totalYears),
    [annualRent, filingStatus, totalYears],
  );
  const totalThrough2026 = useMemo(
    () => calcAllYearsTotal(annualRent, filingStatus, TAX_YEARS),
    [annualRent, filingStatus],
  );
  const totalFrom2023 = useMemo(
    () => calcAllYearsTotal(annualRent, filingStatus, unclaimedTotalYears(false)),
    [annualRent, filingStatus],
  );

  const fmt = (n: number) =>
    `€${Math.round(n).toLocaleString('en-IE')}`;

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="Rent tax credit: how much, and how to claim">
        <p>See how much the rent tax credit is for 2022–2027. Free to use — no account needed.</p>
        <TrustStrip
          sources={[{ label: 'Revenue', href: 'https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/land-and-property/rent-credit/index.aspx' }]}
        />
        <TaxDisclaimer />
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* ── Left column: Inputs ── */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Home className="h-5 w-5 text-brand-600" />
              Your Rental Details
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <CalculatorInput
                label="Rent you paid in the year (€)"
                value={annualRent}
                onChange={setAnnualRent}
                prefix="€"
              />
              <SelectField
                label="Tax Year"
                value={taxYear}
                onChange={(v) => setTaxYear(Number(v))}
                options={SELECTABLE_TAX_YEARS.map((y) => ({ label: `${y} tax year`, value: y }))}
              />
              <SelectField
                label="Filing Status"
                value={filingStatus}
                onChange={(v) => setFilingStatus(v as FilingStatus)}
                options={[
                  { label: 'Single', value: 'single' },
                  { label: 'Jointly Assessed Couple', value: 'jointly' },
                ]}
              />
            </div>
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 flex items-start gap-2">
              <Info className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <span>
                Sharing a home? Each tenant, or each couple, claims only on the rent they pay. Enter only your own
                share of the rent.
              </span>
            </div>
          </div>

          {/* ── Calculation breakdown ── */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              How your credit is calculated
            </h2>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 text-sm flex-wrap">
              <div className="rounded-lg bg-orange-50 border border-orange-200 px-3 py-2 text-orange-900 font-medium">
                You paid {fmt(annualRent)} in rent
              </div>
              <ArrowRight className="h-4 w-4 text-gray-400 hidden sm:block" />
              <div className="rounded-lg bg-orange-50 border border-orange-200 px-3 py-2 text-orange-900 font-medium">
                20% = {fmt(result.twentyPercent)}
              </div>
              <ArrowRight className="h-4 w-4 text-gray-400 hidden sm:block" />
              <div className="rounded-lg bg-orange-50 border border-orange-200 px-3 py-2 text-orange-900 font-medium">
                Capped at {fmt(result.maxCredit)}
              </div>
              <ArrowRight className="h-4 w-4 text-gray-400 hidden sm:block" />
              <div className="rounded-lg bg-green-100 border border-green-300 px-3 py-2 text-green-900 font-bold">
                Credit = {fmt(result.creditClaimed)}
              </div>
            </div>

            <div className="mt-4 space-y-2 text-sm text-gray-600">
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span>Annual rent paid</span>
                <span className="font-semibold text-gray-900">{fmt(annualRent)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span>20% of rent</span>
                <span className="font-semibold text-gray-900">{fmt(result.twentyPercent)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span>
                  Maximum credit ({taxYear},{' '}
                  {filingStatus === 'jointly' ? 'jointly assessed' : 'single'})
                </span>
                <span className="font-semibold text-gray-900">{fmt(result.maxCredit)}</span>
              </div>
              <div className="flex justify-between py-1 font-bold text-base text-gray-900">
                <span>{selected2022Closed ? 'Credit for 2022 (no longer claimable)' : `Credit you can claim (${taxYear})`}</span>
                <span className="text-green-700">{fmt(result.creditClaimed)}</span>
              </div>
            </div>
          </div>

          {/* ── All years unclaimed ── */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-1 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-orange-500" />
              Unclaimed credits across all years
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              {claim2022Open === true && (
                <>
                  If you haven&apos;t claimed for 2022–2026, here&apos;s what you could still recover. The total
                  covers the past years 2022 to 2025 and the current year, 2026. The deadline for a 2022 claim is
                  31 December 2026; from 1 January 2027, 2022 can no longer be claimed.
                </>
              )}
              {claim2022Open === false && (
                <>
                  If you haven&apos;t claimed for 2023–2026, here&apos;s what you could still recover, plus an
                  estimate for 2027. The 2027 amount assumes you pay the rent you entered by the end of 2027. The deadline for a 2022 claim was
                  31 December 2026, so 2022 can no longer be claimed. The 2022 amount is shown for reference only and
                  is not included in the total.
                </>
              )}
              {claim2022Open === null && (
                <>
                  During 2026, if you haven&apos;t claimed for 2022–2026, the total below shows what you could still
                  recover. From 1 January 2027, 2022 can no longer be claimed, and the total covers 2023–2027. Each
                  total covers the past years still within the four-year limit and the current year. The current
                  year&apos;s amount assumes you pay the rent you entered by the end of that year.
                </>
              )}
            </p>
            <div className="grid grid-cols-3 gap-2 mb-4 sm:grid-cols-5">
              {breakdownYears.map((year) => {
                const { creditClaimed } = calcRentCredit(annualRent, year, filingStatus);
                return (
                  <div
                    key={year}
                    className={`rounded-lg p-2 text-center border sm:p-3 ${
                      year === taxYear
                        ? 'border-orange-400 bg-orange-100'
                        : 'border-orange-200 bg-white'
                    }`}
                  >
                    <div className="text-xs font-semibold text-gray-700 mb-1">{year}</div>
                    <div className="text-sm font-bold text-orange-700">{fmt(creditClaimed)}</div>
                    {year === 2022 && claim2022Open === false && (
                      <div className="text-[10px] leading-tight text-gray-500 mt-1">No longer claimable</div>
                    )}
                    {year === 2027 && claim2022Open === null && (
                      <div className="text-[10px] leading-tight text-gray-500 mt-1">In the total from 1 January 2027</div>
                    )}
                  </div>
                );
              })}
            </div>
            {claim2022Open === null ? (
              <div className="rounded-lg bg-orange-700 text-white px-4 py-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">During 2026, you could claim up to (2022–2026, including the current year)</span>
                  <span className="text-2xl font-bold">{fmt(totalThrough2026)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold">From 1 January 2027, you could claim up to (2023–2026, plus an estimate for 2027)</span>
                  <span className="text-2xl font-bold">{fmt(totalFrom2023)}</span>
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-orange-700 text-white px-4 py-3 flex items-center justify-between">
                <span className="font-semibold">
                  {claim2022Open
                    ? 'You could claim up to (2022–2026, including the current year)'
                    : 'You could claim up to (2023–2026, plus an estimate for 2027)'}
                </span>
                <span className="text-2xl font-bold">{fmt(allYearsTotal)}</span>
              </div>
            )}
            <p className="text-xs text-gray-500 mt-2">
              Amounts are for the rent you entered. You have 4 years from the end of each tax year to make a claim.
            </p>
          </div>
        </div>

        {/* ── Right column: Hero result + notes ── */}
        <div className="space-y-6">
          {/* Hero card */}
          <div className="card">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Your {taxYear} Credit
            </h3>
            <div className="text-5xl font-bold text-orange-600 mb-1">
              {fmt(result.creditClaimed)}
            </div>
            <p className="text-sm text-gray-600">
              {selected2022Closed ? 'Credit for 2022, which can no longer be claimed' : `Tax credit claimable for ${taxYear}`}
            </p>
            <div className="mt-4 pt-4 border-t border-orange-200 text-sm text-gray-700 space-y-1">
              <div className="flex justify-between">
                <span>Potential tax saving</span>
                <span className="font-semibold text-green-700">{fmt(result.creditClaimed)}</span>
              </div>
              <div className="flex justify-between">
                <span>Monthly equivalent</span>
                <span className="font-semibold">
                  {fmt(result.creditClaimed / 12)}/mo
                </span>
              </div>
            </div>
          </div>

          {/* Key facts */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm space-y-3">
            <h3 className="font-semibold text-gray-900 text-sm">Key Facts</h3>
            {[
              { year: '2022–2023', single: '€500', jointly: '€1,000' },
              { year: '2024–2026', single: '€1,000', jointly: '€2,000' },
              { year: '2027', single: '€1,150', jointly: '€2,300' },
            ].map((row) => (
              <div key={row.year} className="text-xs rounded-lg bg-gray-50 border border-gray-100 p-3">
                <div className="font-semibold text-gray-700 mb-1">{row.year}</div>
                <div className="flex justify-between text-gray-600">
                  <span>Single: <strong>{row.single}</strong></span>
                  <span>Couple: <strong>{row.jointly}</strong></span>
                </div>
              </div>
            ))}
            <p className="text-xs text-gray-500">
              Credit = 20% of rent, capped at the limit above. Non-refundable — cannot reduce tax below zero.
            </p>
          </div>
        </div>
      </div>

      <HowToClaimSection />

      {/* ── SEO / Info Section ── */}
      <section className="mt-10 space-y-6">
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">About the Rent Tax Credit</h2>
          <div className="grid md:grid-cols-2 gap-6 text-sm text-gray-700">

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">What is the Rent Tax Credit?</h3>
              <p>
                The Rent Tax Credit is an income tax credit for people who pay rent on their private
                residential accommodation. It was introduced from 1 January 2022 as part of the
                Government&apos;s housing cost relief measures and is available through to the end of 2028.
                For 2024 to 2026 it is worth up to €1,000 per year for a single person, or €2,000 for a jointly
                assessed couple. For 2027 and 2028 it is worth up to €1,150 per year for a single person, or €2,300
                for a jointly assessed couple.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Eligibility criteria</h3>
              <ul className="space-y-1">
                {[
                  'You pay rent for private rented accommodation',
                  'Your tenancy is registered with the Residential Tenancies Board (RTB)',
                  'You are not receiving the Housing Assistance Payment (HAP), Rental Accommodation Scheme (RAS), or similar state housing support',
                  'The landlord is not a local authority or approved housing body',
                  'The landlord is not your parent or your child',
                  'You are an Irish income tax payer',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">What accommodation qualifies?</h3>
              <ul className="space-y-1">
                {[
                  'Your principal private residence (main home)',
                  'A second home used for work purposes (e.g., renting near your workplace during the week)',
                  'Accommodation rented for your child while they attend third-level education (student digs)',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Home className="h-4 w-4 text-orange-400 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Budget 2027 update</h3>
              <p className="mb-2">
                From 1 January 2027, the Rent Tax Credit increases to €1,150 for single individuals and
                €2,300 for jointly assessed couples, for both 2027 and 2028. It remains 20% of the rent you
                paid, up to these limits, and the existing eligibility conditions continue to apply.
                The credit is available <strong>through to the end of 2028</strong>.{' '}
                <a href={RENT_CREDIT_2027_SOURCE} className="underline" target="_blank" rel="noopener noreferrer">
                  Department of Finance announcement
                </a>
              </p>
              <div className="rounded-lg bg-amber-100 border border-amber-300 px-3 py-2 text-amber-900 text-xs font-medium">
                Credit available to end of 2028 — plan your claims accordingly
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Important deadlines</h3>
              <div className="space-y-2 text-sm">
                {[
                  { year: '2022', deadline: '31 December 2026' },
                  { year: '2023', deadline: '31 December 2027' },
                  { year: '2024', deadline: '31 December 2028' },
                  { year: '2025', deadline: '31 December 2029' },
                  { year: '2026', deadline: '31 December 2030' },
                  { year: '2027', deadline: '31 December 2031' },
                ].map(({ year, deadline }) => (
                  <div key={year} className="flex justify-between border-b border-orange-200 pb-1">
                    <span className="font-medium">{year} claim</span>
                    <span className="text-orange-700 font-semibold">Deadline: {deadline}</span>
                  </div>
                ))}
                <p className="text-xs text-gray-500 pt-1">
                  You have 4 years from the end of the relevant tax year to claim. The deadline for a 2022 claim is
                  31 December 2026; from 1 January 2027, 2022 can no longer be claimed.
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Related checks */}
        <div className="rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-700" data-testid="rent-credit-related">
          <h2 className="font-semibold text-gray-900 mb-2">Related checks</h2>
          <p>
            Paid too much tax in past years? Run the{' '}
            <Link href="/paye-refund-check" className="underline underline-offset-2">PAYE refund check</Link>. To see your
            take-home pay after credits, use the{' '}
            <Link href="/" className="underline underline-offset-2">take-home pay calculator</Link>.
          </p>
        </div>

        {/* Disclaimer */}
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-xs text-gray-500">
          Based on published Irish tax bands; not advice. The Rent Tax Credit is non-refundable and
          can only reduce income tax to zero. Check your entitlement on Revenue.ie.
        </div>
      </section>

      <Faq items={RENT_CREDIT_FAQ} id="rent-credit-faq" />
      <WebAppJsonLd {...RENT_CREDIT_APP} />
      <RelatedCalculators current="rent-credit" />
    </main>
  );
}
