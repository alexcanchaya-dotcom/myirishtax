import MedicalExpensesReliefClient from './MedicalExpensesReliefClient';
import { pageMeta } from '@/lib/pageMeta';

export const metadata = pageMeta({
  title: 'Medical expenses tax relief calculator (Ireland) | MyIrishTax',
  description:
    'Estimate Irish tax back on health (medical) expenses at 20%, and on nursing home fees at up to 40%, using the 2026 standard rate bands. Income tax only. Estimate only; not financial or tax advice.',
  path: '/medical-expenses-relief',
});

export default function Page() {
  return <MedicalExpensesReliefClient />;
}
