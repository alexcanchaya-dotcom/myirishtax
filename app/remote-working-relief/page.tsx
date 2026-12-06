import RemoteWorkingReliefClient from './RemoteWorkingReliefClient';
import { pageMeta } from '@/lib/pageMeta';

export const metadata = pageMeta({
  title: 'Working from home tax relief calculator (Ireland) | MyIrishTax',
  description:
    'Estimate Irish Remote Working Relief on electricity, heating and broadband, and the €3.20 a day your employer may pay tax-free. Relief is income tax only, not USC or PRSI. Estimate only; not financial or tax advice.',
  path: '/remote-working-relief',
});

export default function Page() {
  return <RemoteWorkingReliefClient />;
}
