import TuitionFeesReliefClient from './TuitionFeesReliefClient';
import { pageMeta } from '@/lib/pageMeta';

export const metadata = pageMeta({
  title: 'Tuition fees tax relief calculator (Ireland, 2026) | MyIrishTax',
  description:
    'Work out your Irish tax relief on third-level college fees: 20% of qualifying fees up to €7,000 per course, after the €3,000 full-time or €1,500 part-time disregard. Shows the proposed lower 2026 disregard too. Estimate only; not financial or tax advice.',
  path: '/tuition-fees-relief',
});

export default function Page() {
  return <TuitionFeesReliefClient />;
}
