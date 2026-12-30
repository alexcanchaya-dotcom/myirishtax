/** FAQ and schema copy for /exit-tax-ireland and /rent-tax-credit (figures only from those pages). */
import type { FaqItem } from '@/components/Faq';

const exitTaxFaqItems: FaqItem[] = [
  {
    q: 'What is the exit tax rate in Ireland?',
    a: 'For individuals the rate is 38% since 1 January 2026. The Finance (No. 2) Bill 2026 cuts it to 35% from 1 January 2027 (section 29), but that only becomes law when the Finance Act is passed and signed.',
  },
  {
    q: 'Do ETFs pay exit tax or capital gains tax?',
    a: 'Many ETFs domiciled in the EU, EEA or OECD are taxed under the exit tax regime rather than capital gains tax. Shares and other assets taxed under capital gains tax are separate.',
  },
  {
    q: 'What is deemed disposal?',
    a: 'Every 8 years after you buy, you are taxed as if you had sold, even if you have not. Budget 2027 did not change this. Tax paid on a deemed disposal is credited when you finally sell.',
  },
  {
    q: 'How do I pay exit tax on a foreign ETF?',
    a: 'Funds outside Ireland cannot deduct Irish exit tax for you, so for EU, EEA and OECD funds and ETFs you report and pay it yourself through your tax return (Form 11).',
  },
];

export const EXIT_TAX_FAQ: FaqItem[] = exitTaxFaqItems.map((item) => ({
  ...item,
  a: item.a.replace(
    'For individuals the rate is 38% since 1 January 2026.',
    'For individuals the 2026 rate is 38% (from 1 January 2026 to 31 December 2026).',
  ),
}));

export const RENT_CREDIT_FAQ: FaqItem[] = [
  {
    q: 'How much is the rent tax credit?',
    a: 'It is worth up to €1,000 per year for a single person, or €2,000 for a jointly assessed couple, for 2024 to 2026. For 2022 and 2023 it was €500, or €1,000 for a couple.',
  },
  {
    q: 'What is the deadline to claim the rent tax credit for 2022?',
    a: 'You have 4 years from the end of the tax year to claim, so the 2022 claim deadline is 31 December 2026 and the 2023 deadline is 31 December 2027.',
  },
  {
    q: 'Who can claim the rent tax credit?',
    a: 'You pay rent for private rented accommodation registered with the Residential Tenancies Board, you do not get HAP, RAS or similar state housing support, and the landlord is not a local authority, an approved housing body, or your parent or child.',
  },
  {
    q: 'Can I get the rent tax credit if I pay no income tax?',
    a: 'No. The credit is non-refundable and can only reduce income tax to zero.',
  },
];

export const RENT_CREDIT_APP = {
  name: 'Rent tax credit calculator',
  path: '/rent-tax-credit',
  description: 'Check your rent tax credit for 2022 to 2026: up to €1,000, or €2,000 for a couple. Free, based on published rates; not advice.',
};
