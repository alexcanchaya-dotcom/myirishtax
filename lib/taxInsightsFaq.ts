import type { FaqItem } from '@/components/Faq';
import { CGT_BILL_STATUS } from './capitalGainsTax';
import {
  calculateTaxInsightSnapshot,
  compareBudget2027Insight,
  VERIFIED_TAX_THRESHOLDS,
} from './taxInsights';

const eur = (n: number) => `€${Math.round(n).toLocaleString('en-IE')}`;
const pct = (n: number) => `${n.toFixed(1)}%`;

/**
 * Visible FAQ items for /effective-tax-rate-ireland, computed directly from the tax engine
 * and verified Budget 2027 / Finance (No. 2) Bill 2026 sources.
 */
export function buildTaxInsightsFaq(): FaqItem[] {
  const single60 = compareBudget2027Insight({ income: 60000, profile: 'single' });
  const single80_2027 = calculateTaxInsightSnapshot({
    income: 80000,
    profile: 'single',
    taxYear: 2027,
  });

  return [
    {
      q: 'What is the difference between effective tax rate and marginal tax rate in Ireland?',
      a: `Your effective tax rate is the total share of your gross salary paid in Income Tax, USC and PRSI combined. Your marginal tax rate is the tax rate on your next €1,000 of pay. Because tax credits and the 20% standard rate band cushion the lower slices of your income, your effective rate is always lower than your marginal rate. For example, a single PAYE earner on €80,000 in 2027 has a marginal rate of ${pct(single80_2027.marginalRatePct)} on extra pay, but an effective tax rate of ${pct(single80_2027.effectiveRatePct)} across their whole salary.`,
    },
    {
      q: 'Where do the 40% Income Tax band and the 52%+ combined marginal rate start?',
      a: `For a single PAYE earner, the 40% Income Tax rate starts above ${eur(VERIFIED_TAX_THRESHOLDS.singleBand2026)} in 2026 and moves to ${eur(VERIFIED_TAX_THRESHOLDS.singleBand2027)} in 2027 under Budget 2027. The 8% USC band starts above ${eur(VERIFIED_TAX_THRESHOLDS.uscTopBandStart)} in both years. Once income passes ${eur(VERIFIED_TAX_THRESHOLDS.uscTopBandStart)}, every extra euro pays 40% Income Tax, 8% USC and Class A PRSI (4.35% from 1 October 2026, rising to 4.5% from 1 October 2027).`,
    },
    {
      q: 'How much does Budget 2027 save a typical PAYE worker?',
      a: `Using the verified Budget 2027 bands, credits and USC thresholds, a single PAYE earner on €60,000 is estimated to take home ${eur(single60.takeHomeDiffAnnual)} more over the full year in 2027 compared with 2026 (about €${single60.takeHomeDiffWeekly.toFixed(2)} a week), after accounting for the wider 20% band, higher personal and employee credits, the higher 2% USC ceiling and the scheduled Class A PRSI increase.`,
    },
    {
      q: 'Are the Budget 2027 figures final law yet?',
      a: `The 2027 Income Tax and USC figures match Budget 2027 Tax Policy Changes and sections 3–4 of the Finance (No. 2) Bill 2026. When last checked on ${CGT_BILL_STATUS.checkedOn}, the Oireachtas bill tracker still listed Enacted (signing into law by the President) as a future stage, so 2027 figures are provisional until the Finance (No. 2) Bill 2026 is signed into law. Class A PRSI rates are already enacted under the Social Welfare (Miscellaneous Provisions) Act 2024.`,
    },
    {
      q: 'Why does PRSI increase slightly in 2027 even though Income Tax falls?',
      a: 'Under the Social Welfare (Miscellaneous Provisions) Act 2024, employee Class A PRSI rose from 4.2% to 4.35% on 1 October 2026 and is scheduled to rise to 4.5% on 1 October 2027. Across a full calendar year, the weighted average PRSI rate is higher in 2027 than in 2026, which offsets a small part of the Income Tax and USC reductions.',
    },
    {
      q: 'Does this page include pension contributions, BIK, or extra tax credits?',
      a: 'No. These insights model standard PAYE employment with personal and employee tax credits only (and joint assessment for married profiles) so you can compare headline rates cleanly. Use the full take-home pay calculator to include pension relief, Rent Tax Credit, age relief or other credits. Estimate only, not tax advice.',
    },
  ];
}

/** BreadcrumbList JSON-LD for /effective-tax-rate-ireland. */
export function buildTaxInsightsBreadcrumbJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'MyIrishTax',
        item: 'https://myirishtax.com/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Tax Insights: Budget 2027 & Effective Tax Rate Ireland',
        item: 'https://myirishtax.com/effective-tax-rate-ireland',
      },
    ],
  };
}
