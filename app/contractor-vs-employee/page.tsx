import ContractorVsEmployeeClient from './ContractorVsEmployeeClient';
import { pageMeta } from '@/lib/pageMeta';

export const metadata = pageMeta({
  title: 'Contractor vs employee tax calculator (Ireland) | MyIrishTax',
  description:
    'Compare Irish take-home pay on the same yearly gross as a PAYE employee versus a sole trader (Class S). Income tax, USC and PRSI at 2026 rates. Estimate only; not financial or tax advice.',
  path: '/contractor-vs-employee',
});

export default function Page() {
  return <ContractorVsEmployeeClient />;
}
