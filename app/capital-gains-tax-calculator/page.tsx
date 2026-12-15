import CapitalGainsTaxClient from './CapitalGainsTaxClient';
import { CgtProCta } from '@/components/paywall/CgtProCta';
import { pageMeta } from '@/lib/pageMeta';

export const metadata = pageMeta({
  title: 'CGT Calculator Ireland 2026: 31% Rate, Pay by 15 Dec/31 Jan',
  description:
    'Estimate Irish capital gains tax: 31% rate from 7 Oct 2026 (provisional), €1,270 exemption, pay by 15 Dec or 31 Jan. Free. Estimate only, not tax advice.',
  path: '/capital-gains-tax-calculator',
});

export default function Page() {
  // Hidden unless NEXT_PUBLIC_STRIPE_ENABLED=true.
  return <CapitalGainsTaxClient proNote={<CgtProCta />} />;
}
