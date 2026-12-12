import CapitalGainsTaxClient from './CapitalGainsTaxClient';
import { CgtProCta } from '@/components/paywall/CgtProCta';
import { pageMeta } from '@/lib/pageMeta';

export const metadata = pageMeta({
  title: 'Capital gains tax calculator (Ireland, 2026): CGT on a sale | MyIrishTax',
  description:
    'Estimate Irish capital gains tax on a sale or gift: allowable costs, losses, the €1,270 exemption, the 31% rate from 7 October 2026 (provisional until the Finance (No. 2) Bill is enacted) and when to pay. Estimate only; not financial or tax advice.',
  path: '/capital-gains-tax-calculator',
});

export default function Page() {
  // Hidden unless NEXT_PUBLIC_STRIPE_ENABLED=true.
  return <CapitalGainsTaxClient proNote={<CgtProCta />} />;
}
