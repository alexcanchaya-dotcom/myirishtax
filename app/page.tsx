import HomeClient from './HomeClient';
import { irishToday } from '@/lib/cgtDeadlinePhase';

// Rebuild hourly so the CGT link text moves on from 15 December without a deploy.
export const revalidate = 3600;

export const metadata = {
  alternates: { canonical: '/' }
};

export default function Page() {
  return <HomeClient serverDay={irishToday()} />;
}
