import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  DECEMBER_PAYMENT_CHECKLIST,
  calculateDecemberSplit
} from '@/lib/cgtDecemberSplitHelper';
import DecemberCgtSplitHelper from '@/app/cgt-december-disposals-31-january/DecemberCgtSplitHelper';
import CgtDecemberDisposalsPage from '@/app/cgt-december-disposals-31-january/page';

const readRepoFile = (rel: string) =>
  fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

describe('calculateDecemberSplit', () => {
  it('calculates December-only gain of €10,000 with full €1,270 exemption', () => {
    const r = calculateDecemberSplit({
      janNovNetGains: 0,
      decemberNetGains: 10_000
    });
    expect(r.exemptionUsedEarlier).toBe(0);
    expect(r.exemptionRemainingForDecember).toBe(1_270);
    expect(r.exemptionUsedDecember).toBe(1_270);
    expect(r.decemberTaxableGain).toBe(8_730);
    expect(r.cgtDueAt31).toBe(2_706.3);
    expect(r.cgtDueAt33).toBe(2_880.9);
    expect(r.rateDifference).toBe(174.6);
    expect(r.hasEarlierPeriodGains).toBe(false);
    expect(r.decemberPaymentDueDate).toBe('2027-01-31');
    expect(r.suggestedPayByDate).toBe('2027-01-29');
    expect(r.returnDueDate).toBe('2027-10-31');
  });

  it('splits the €1,270 exemption when Jan–Nov gains use part of it (€500 -> €770 remaining)', () => {
    const r = calculateDecemberSplit({
      janNovNetGains: 500,
      decemberNetGains: 10_000
    });
    expect(r.exemptionUsedEarlier).toBe(500);
    expect(r.exemptionRemainingForDecember).toBe(770);
    expect(r.exemptionUsedDecember).toBe(770);
    expect(r.decemberTaxableGain).toBe(9_230);
    expect(r.cgtDueAt31).toBe(2_861.3);
    expect(r.cgtDueAt33).toBe(3_045.9);
    expect(r.rateDifference).toBe(184.6);
    expect(r.hasEarlierPeriodGains).toBe(true);
  });

  it('leaves €0 exemption for December when Jan–Nov gains exceed €1,270', () => {
    const r = calculateDecemberSplit({
      janNovNetGains: 3_000,
      decemberNetGains: 10_000
    });
    expect(r.exemptionUsedEarlier).toBe(1_270);
    expect(r.exemptionRemainingForDecember).toBe(0);
    expect(r.exemptionUsedDecember).toBe(0);
    expect(r.decemberTaxableGain).toBe(10_000);
    expect(r.cgtDueAt31).toBe(3_100);
    expect(r.cgtDueAt33).toBe(3_300);
    expect(r.rateDifference).toBe(200);
  });

  it('respects the exemptionAlreadyUsed toggle even when Jan–Nov input is 0', () => {
    const r = calculateDecemberSplit({
      janNovNetGains: 0,
      decemberNetGains: 10_000,
      exemptionAlreadyUsed: true
    });
    expect(r.exemptionUsedEarlier).toBe(1_270);
    expect(r.exemptionRemainingForDecember).toBe(0);
    expect(r.decemberTaxableGain).toBe(10_000);
    expect(r.cgtDueAt31).toBe(3_100);
    expect(r.cgtDueAt33).toBe(3_300);
    expect(r.rateDifference).toBe(200);
  });

  it('handles zero, negative, and non-finite inputs safely', () => {
    const r = calculateDecemberSplit({
      janNovNetGains: -500,
      decemberNetGains: -100
    });
    expect(r.janNovNetGains).toBe(0);
    expect(r.decemberNetGains).toBe(0);
    expect(r.exemptionRemainingForDecember).toBe(1_270);
    expect(r.exemptionUsedDecember).toBe(0);
    expect(r.decemberTaxableGain).toBe(0);
    expect(r.cgtDueAt31).toBe(0);
    expect(r.cgtDueAt33).toBe(0);
    expect(r.rateDifference).toBe(0);

    const nanResult = calculateDecemberSplit({
      janNovNetGains: Number.NaN,
      decemberNetGains: Number.POSITIVE_INFINITY
    });
    expect(nanResult.decemberTaxableGain).toBe(0);
    expect(nanResult.cgtDueAt31).toBe(0);
  });
});

describe('DecemberCgtSplitHelper SSR and page mounting', () => {
  const helperHtml = renderToStaticMarkup(
    React.createElement(DecemberCgtSplitHelper)
  );
  const pageHtml = renderToStaticMarkup(
    React.createElement(CgtDecemberDisposalsPage)
  );

  it('renders the default €10,000 December illustration, 31% vs 33% figures, and checklist items', () => {
    expect(helperHtml).toContain('data-testid="december-cgt-split-helper"');
    expect(helperHtml).toContain('€1,270');
    expect(helperHtml).toContain('€8,730.00');
    expect(helperHtml).toContain('€2,706.30');
    expect(helperHtml).toContain('€2,880.90');
    expect(helperHtml).toContain('€174.60');
    expect(helperHtml).toContain('0 of 5 checked');
    expect(helperHtml).toContain('Friday 29 January 2027');
    expect(helperHtml).toContain('our suggestion, not a Revenue rule');
    expect(helperHtml).toContain('31 October 2027');
    expect(helperHtml).toContain('Estimate only, not tax advice.');
    expect(helperHtml).toContain('paid as soon as possible');
    expect(DECEMBER_PAYMENT_CHECKLIST).toHaveLength(5);
    for (const item of DECEMBER_PAYMENT_CHECKLIST) {
      expect(helperHtml).toContain(item.label);
    }
  });

  it('mounts cleanly on /cgt-december-disposals-31-january', () => {
    expect(pageHtml).toContain('data-testid="december-cgt-split-helper"');
    expect(pageHtml).toContain('31 January 2027 payment readiness checklist');
    expect(pageHtml).toContain('0 of 5 checked');
  });

  it('enforces guardrails: no personal names, phone numbers, ACCA claims, or stale Pay by 15 December 2026', () => {
    const sources = [
      helperHtml,
      pageHtml,
      readRepoFile('lib/cgtDecemberSplitHelper.ts'),
      readRepoFile(
        'app/cgt-december-disposals-31-january/DecemberCgtSplitHelper.tsx'
      ),
      readRepoFile('app/cgt-december-disposals-31-january/page.tsx')
    ];
    for (const s of sources) {
      expect(s).not.toMatch(
        /Aleksander|Aleks|Canchaya|McAllen|85s*760s*4985|ACCA|accountant|reviewed by|checked by/i
      );
      expect(s).not.toContain('Pay by 15 December 2026');
    }
  });
});
