import HelpToBuyClient from './HelpToBuyClient';
import { pageMeta } from '@/lib/pageMeta';

export const metadata = pageMeta({
  title: 'Help to Buy calculator (Ireland): how much can you get? | MyIrishTax',
  description:
    'Estimate your Irish Help to Buy refund: the lesser of €35,000 (from 7 October 2026), 10% of the price of a new home, or the Income Tax and DIRT you paid in the last four years. Estimate only; not financial or tax advice.',
  path: '/help-to-buy-calculator',
});

export default function Page() {
  return <HelpToBuyClient />;
}
