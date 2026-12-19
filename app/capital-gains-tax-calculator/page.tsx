import CapitalGainsTaxClient from './CapitalGainsTaxClient';
import MarriedCoupleCgtHelper from './MarriedCoupleCgtHelper';
import { pageMeta } from '@/lib/pageMeta';
import {
  calculatorMeta,
  cgtSchedule,
  irishToday
} from '@/lib/cgtDeadlinePhase';

// Rebuild the static page hourly so the dates box, FAQ and title move on from 15 December without a deploy.
export const revalidate = 3600;

export function generateMetadata() {
  const { title, description } = calculatorMeta(cgtSchedule(irishToday())!);
  return pageMeta({
    title,
    description,
    path: '/capital-gains-tax-calculator',
  });
}

export default function Page() {
  return (
    <>
      <CapitalGainsTaxClient serverDay={irishToday()} />
      <MarriedCoupleCgtHelper />
    </>
  );
}
