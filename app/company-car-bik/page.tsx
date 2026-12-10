import CompanyCarBikClient from './CompanyCarBikClient';
import { pageMeta } from '@/lib/pageMeta';

export const metadata = pageMeta({
  title: 'Company car BIK calculator (Ireland) | MyIrishTax',
  description:
    'Estimate the 2026 Irish Benefit in Kind on an employer-provided car from Original Market Value, CO2 and business kilometres, including the electric-car reduction. Estimate only; not financial or tax advice.',
  path: '/company-car-bik',
});

export default function Page() {
  return <CompanyCarBikClient />;
}
