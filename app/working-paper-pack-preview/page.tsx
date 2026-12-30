import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { WorkingPaperPackClient } from '@/components/WorkingPaperPackClient';
import { isWorkingPaperPackEnabled, workingPaperStatusLabels } from '@/lib/workingPaperPack';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '2026/2027 CGT & PAYE Working-Paper Pack (Draft Prototype) | MyIrishTax',
  description:
    'Flag-gated draft prototype for the printable 2026/2027 Irish CGT & PAYE Working-Paper Pack. Estimate only, not tax advice.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function WorkingPaperPackPreviewPage() {
  if (!isWorkingPaperPackEnabled()) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="print:hidden">
        <PageHeader title="2026/2027 CGT & PAYE Working-Paper Pack">
          <p>
            Generate a clean, printable A4 working paper combining your 2026 vs 2027 Irish PAYE, USC &amp; PRSI
            summary, your 2026 CGT disposal split (33% pre-7 Oct / {workingPaperStatusLabels().pageRate}), and your Revenue
            filing checklist.
          </p>
        </PageHeader>
      </div>

      <WorkingPaperPackClient />
    </main>
  );
}
