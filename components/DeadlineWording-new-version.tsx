'use client';

import { useEffect, useState } from 'react';
import {
  irishDayNewVersion,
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

export function PortfolioCgtDeadline({
  taxYear,
  due,
  labels,
}: {
  taxYear: number;
  due: { janToNov: string; december: string };
  labels: { janToNov: string; december: string };
}) {
  const { day, phase } = useIrishDay();
  const first = day > due.janToNov ? 'was due' : 'is due';
  const second = day > due.december ? 'was due' : 'is due';
  return (
    <span key={phase} suppressHydrationWarning>
      {'CGT on disposals from 1 January to 30 November ' + taxYear + ' ' + first + ' by ' + labels.janToNov + '. ' +
        'CGT on December ' + taxYear + ' disposals ' + second + ' by ' + labels.december + '.'}
    </span>
  );
}

export function RentClaimDeadline({ year, deadline }: { year: string; deadline: string }) {
  const { day, phase } = useIrishDay();
  // Keep prebuilt rent credit HTML independent of the build date; mark the row after the browser loads it.
  const text = phase === 'server' ? 'Deadline: ' + deadline : rentClaimDeadlineText(year, deadline, day);
  return (
    <span className="text-orange-700 font-semibold">
      {text}
    </span>
  );
}
