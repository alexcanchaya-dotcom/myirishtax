import DeemedDisposalClient from './DeemedDisposalClient';
import { pageMeta } from '@/lib/pageMeta';

export const metadata = pageMeta({
  title: 'Deemed disposal calculator (Ireland): exit tax every 8 years | MyIrishTax',
  description:
    'Estimate Irish deemed disposal tax on ETFs and funds: 38% exit tax on the gain at each 8th anniversary, and the credit when you sell. Your own growth assumption. Estimate only; not financial or tax advice.',
  path: '/deemed-disposal-calculator',
});

export default function Page() {
  return <DeemedDisposalClient />;
}
