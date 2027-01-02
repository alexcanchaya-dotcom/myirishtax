'use client';

import { useEffect, useState } from 'react';
import {
  irishDayNewVersion,
  portfolioDeadlineText,
  preliminaryTaxLabels,
  rentClaimDeadlineText,
} from '@/lib/deadlineWording-new-version';

// Static pages are built ahead of time. Render the build-time Irish date, then refresh after mounting
// so the wording follows the visitor's current Irish date without a hydration mismatch.
function useIrishDay() {
  const [clientDay, setClientDay] = useState<string | null>(null);
  useEffect(() => {
    const update = () => setClientDay(irishDayNewVersion());
    update();
    document.addEventListener('visibilitychange', update);
    window.addEventListener('focus', update);
    return () => {
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('focus', update);
    };
  }, []);
  return { day: clientDay ?? irishDayNewVersion(), phase: clientDay === null ? 'server' : 'client' };
}

export function PreliminaryTaxLabel({ dueDate, part }: { dueDate: string; part: 'heading' | 'date' }) {
  const { day, phase } = useIrishDay();
  return <span key={phase} suppressHydrationWarning>{preliminaryTaxLabels(dueDate, day)[part]}</span>;
}

export function PortfolioCgtDeadline({ taxYear }: { taxYear: number }) {
  const { day, phase } = useIrishDay();
  return <span key={phase} suppressHydrationWarning>{portfolioDeadlineText(taxYear, day)}</span>;
}

export function RentClaimDeadline({ year, deadline }: { year: string; deadline: string }) {
  const { day, phase } = useIrishDay();
  return (
    <span key={phase} className="text-orange-700 font-semibold" suppressHydrationWarning>
      {rentClaimDeadlineText(year, deadline, day)}
    </span>
  );
}
