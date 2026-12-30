import { CGT_BILL_STATUS } from '@/lib/capitalGainsTax';
import { createElement } from 'react';
import { WorkingPaperPackClient } from '@/components/WorkingPaperPackClient';
import fs from 'fs';
import path from 'path';
import { renderToStaticMarkup } from 'react-dom/server';
import { notFound } from 'next/navigation';
import { SITEMAP_PATHS } from '@/app/sitemap';
import WorkingPaperPackPreviewPage, { metadata } from '@/app/working-paper-pack-preview/page';
import { calculateDecemberSplit } from '@/lib/cgtDecemberSplitHelper';
import { calculateTaxInsightSnapshot, compareBudget2027Insight, type TaxInsightProfile } from '@/lib/taxInsights';
import {
  buildWorkingPaperPack,
  escapeHtml,
  isWorkingPaperPackEnabled,
  renderWorkingPaperHtml,
  workingPaperStatusLabels,
  WORKING_PAPER_DISCLAIMER,
  WORKING_PAPER_PROTOTYPE_BADGE,
} from '@/lib/workingPaperPack';

jest.mock('next/navigation', () => ({
  notFound: jest.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

const mockedNotFound = notFound as jest.MockedFunction<typeof notFound>;

describe('workingPaperPack feature flag & route gating', () => {
  const originalFlag = process.env.NEXT_PUBLIC_WORKING_PAPER_PACK_ENABLED;

  afterEach(() => {
    if (originalFlag === undefined) {
      delete process.env.NEXT_PUBLIC_WORKING_PAPER_PACK_ENABLED;
    } else {
      process.env.NEXT_PUBLIC_WORKING_PAPER_PACK_ENABLED = originalFlag;
    }
    mockedNotFound.mockClear();
  });

  it('is strictly OFF by default', () => {
    delete process.env.NEXT_PUBLIC_WORKING_PAPER_PACK_ENABLED;
    expect(isWorkingPaperPackEnabled()).toBe(false);
    expect(isWorkingPaperPackEnabled({})).toBe(false);
    expect(isWorkingPaperPackEnabled({ NEXT_PUBLIC_WORKING_PAPER_PACK_ENABLED: 'false' })).toBe(false);
    expect(isWorkingPaperPackEnabled({ NEXT_PUBLIC_WORKING_PAPER_PACK_ENABLED: '1' })).toBe(false);
    expect(isWorkingPaperPackEnabled({ NEXT_PUBLIC_WORKING_PAPER_PACK_ENABLED: 'TRUE' })).toBe(false);
    expect(isWorkingPaperPackEnabled({ NEXT_PUBLIC_WORKING_PAPER_PACK_ENABLED: 'true' })).toBe(true);
  });

  it('calls notFound() on /working-paper-pack-preview when flag is OFF', () => {
    delete process.env.NEXT_PUBLIC_WORKING_PAPER_PACK_ENABLED;
    expect(() => WorkingPaperPackPreviewPage()).toThrow('NEXT_NOT_FOUND');
    expect(mockedNotFound).toHaveBeenCalledTimes(1);
  });

  it('renders prototype page when flag is explicitly true', () => {
    process.env.NEXT_PUBLIC_WORKING_PAPER_PACK_ENABLED = 'true';
    const html = renderToStaticMarkup(WorkingPaperPackPreviewPage());
    expect(mockedNotFound).not.toHaveBeenCalled();
    expect(html).toContain(WORKING_PAPER_PROTOTYPE_BADGE);
    expect(html).toContain(WORKING_PAPER_DISCLAIMER);
    expect(html).toContain('Print / Save as PDF');
    expect(html).toContain('Download Working Paper (.html)');
  });

  it('sets robots noindex, nofollow and is excluded from sitemap', () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(SITEMAP_PATHS).not.toContain('/working-paper-pack-preview');
  });
});

describe('buildWorkingPaperPack engine consistency', () => {
  it('matches verified 2026 & 2027 PAYE/USC/PRSI engines across all filing profiles', () => {
    const profiles: TaxInsightProfile[] = ['single', 'married-one', 'married-two'];
    for (const profile of profiles) {
      const pack = buildWorkingPaperPack({
        profile,
        grossSalary2026: 75000,
        grossSalary2027: 80000,
        ...(profile === 'married-two' ? { spouseSalary2026: 40000, spouseSalary2027: 42000 } : {}),
        janNovNetCgtGain2026: 4500,
        decNetCgtGain2026: 6200,
        priorYearCgtLosses: 1000,
        generatedDate: '2026-12-22',
      });

      const expected2026 = calculateTaxInsightSnapshot({
        income: 75000,
        profile,
        taxYear: 2026,
        ...(profile === 'married-two' ? { spouseIncome: 40000 } : {}),
      });
      const expected2027 = calculateTaxInsightSnapshot({
        income: 80000,
        profile,
        taxYear: 2027,
        ...(profile === 'married-two' ? { spouseIncome: 42000 } : {}),
      });
      const expectedPolicy = compareBudget2027Insight({
        income: 80000,
        profile,
        ...(profile === 'married-two' ? { spouseIncome: 42000 } : {}),
      });

      expect(pack.paye.y2026).toEqual(expected2026);
      expect(pack.paye.y2027).toEqual(expected2027);
      expect(pack.paye.budget2027PolicyImpact).toEqual(expectedPolicy);
      expect(pack.paye.netAnnualChange).toBeCloseTo(expected2027.netAnnual - expected2026.netAnnual, 2);
      expect(pack.paye.provisionalStatusNote).toContain(
        CGT_BILL_STATUS.enacted
          ? 'Budget 2027 tax changes and the 31% CGT rate have been enacted.'
          : 'Finance (No. 2) Bill 2026',
      );
    }
  });

  it('matches verified CGT 31%/33%/€1,270 split, prior-year losses, and due dates', () => {
    const pack = buildWorkingPaperPack({
      profile: 'single',
      grossSalary2026: 75000,
      grossSalary2027: 75000,
      janNovNetCgtGain2026: 4500,
      decNetCgtGain2026: 6200,
      priorYearCgtLosses: 1000,
      generatedDate: '2026-12-22',
    });

    // €1,000 prior losses reduce Jan–Nov from €4,500 to €3,500 before €1,270 exemption
    const expectedSplit = calculateDecemberSplit({
      janNovNetGains: 3500,
      decemberNetGains: 6200,
    });

    expect(pack.cgt.priorLossesAppliedToJanNov).toBe(1000);
    expect(pack.cgt.priorLossesAppliedToDec).toBe(0);
    expect(pack.cgt.priorLossesCarryForward).toBe(0);
    expect(pack.cgt.split).toEqual(expectedSplit);
    expect(pack.cgt.split.exemptionUsedEarlier).toBe(1270);
    expect(pack.cgt.split.exemptionUsedDecember).toBe(0);
    expect(pack.cgt.janNovTaxableGain).toBe(2230);
    expect(pack.cgt.janNovCgtAt33).toBeCloseTo(2230 * 0.33, 2);
    expect(pack.cgt.janNovCgtAt31).toBeCloseTo(2230 * 0.31, 2);
    expect(pack.cgt.split.decemberTaxableGain).toBe(6200);
    expect(pack.cgt.split.cgtDueAt31).toBeCloseTo(6200 * 0.31, 2);
    expect(pack.cgt.split.cgtDueAt33).toBeCloseTo(6200 * 0.33, 2);
    expect(pack.cgt.split.rateDifference).toBeCloseTo(6200 * 0.02, 2);
    expect(pack.cgt.decemberPaymentDueDate).toBe('2027-01-31');
    expect(pack.cgt.suggestedPayByDate).toBe('2027-01-29');
    expect(pack.cgt.returnDueDate).toBe('2027-10-31');
  });

  it('carries forward excess prior-year CGT losses cleanly', () => {
    const pack = buildWorkingPaperPack({
      profile: 'single',
      grossSalary2026: 50000,
      grossSalary2027: 50000,
      janNovNetCgtGain2026: 1000,
      decNetCgtGain2026: 2000,
      priorYearCgtLosses: 5000,
      generatedDate: '2026-12-22',
    });

    expect(pack.cgt.priorLossesAppliedToJanNov).toBe(1000);
    expect(pack.cgt.priorLossesAppliedToDec).toBe(2000);
    expect(pack.cgt.priorLossesUsedTotal).toBe(3000);
    expect(pack.cgt.priorLossesCarryForward).toBe(2000);
    expect(pack.cgt.janNovTaxableGain).toBe(0);
    expect(pack.cgt.split.decemberTaxableGain).toBe(0);
    expect(pack.cgt.split.cgtDueAt31).toBe(0);
    expect(pack.cgt.split.exemptionUnusedTotal).toBe(1270);
  });
});

describe('renderWorkingPaperHtml export, print styling & XSS safety', () => {
  it('produces self-contained A4 print HTML and escapes XSS payloads', () => {
    const maliciousLabel = '<script>alert("xss")</script> & "Record" \'2026\'';
    const pack = buildWorkingPaperPack({
      profile: 'single',
      grossSalary2026: 75000,
      grossSalary2027: 75000,
      janNovNetCgtGain2026: 4500,
      decNetCgtGain2026: 6200,
      priorYearCgtLosses: 1000,
      referenceLabel: maliciousLabel,
      generatedDate: '2026-12-22',
    });

    const html = renderWorkingPaperHtml(pack);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('@page { size: A4;');
    expect(html).toContain('@media print');
    expect(html).toContain(WORKING_PAPER_DISCLAIMER);
    expect(html).toContain('Section 1: 2026 vs 2027 PAYE, USC &amp; PRSI Summary');
    expect(html).toContain('Section 2: 2026 CGT Disposal Working Paper');
    expect(html).toContain('Section 3: Revenue Form CG1 / Form 11 / myAccount Checklist');
    expect(html).toContain(escapeHtml(maliciousLabel));
    expect(html).not.toContain('<script>');
    // Zero external stylesheet/script dependencies
    expect(html).not.toMatch(/https?:\/\/[^\s"']*\.(css|js)/i);
  });
});

describe('workingPaperPack guardrails', () => {
  it('contains zero personal names, phone numbers, ACCA claims, or Stripe keys across all new files', () => {
    const filesToCheck = [
      path.join(process.cwd(), 'lib/workingPaperPack.ts'),
      path.join(process.cwd(), 'components/WorkingPaperPackClient.tsx'),
      path.join(process.cwd(), 'app/working-paper-pack-preview/page.tsx'),
    ];

    const forbidden = [
      /aleksander/i,
      /\baleks\b/i,
      /canchaya/i,
      /mcallen/i,
      /85\s*760\s*4985/,
      /\bacca\b/i,
      /pk_live_/,
      /sk_live_/,
      /stripe/i,
    ];

    for (const file of filesToCheck) {
      const text = fs.readFileSync(file, 'utf8');
      for (const rx of forbidden) {
        expect(text).not.toMatch(rx);
      }
    }
  });
});

describe('working paper labels follow the legislative status (new version)', () => {
  const make = () =>
    buildWorkingPaperPack({
      profile: 'single',
      grossSalary2026: 75000,
      grossSalary2027: 75000,
      janNovNetCgtGain2026: 4500,
      decNetCgtGain2026: 6200,
      priorYearCgtLosses: 1000,
      generatedDate: '2026-12-22',
    });

  it('prints the label for the current status', () => {
    const pack = make();
    expect(pack.cgt.billEnacted).toBe(CGT_BILL_STATUS.enacted);
    const html = renderWorkingPaperHtml(pack);
    const client = renderToStaticMarkup(createElement(WorkingPaperPackClient));
    if (CGT_BILL_STATUS.enacted) {
      expect(html).toContain('<th class="num">2027</th>');
      expect(html).toContain('31% under the Finance (No. 2) Act 2026.');
      for (const out of [html, client]) {
        expect(out).toContain('33% Comparison Difference');
        expect(out).not.toMatch(/Provisional\)|provisional from|31% Prov\.|33% Fallback Difference/);
      }
    } else {
      expect(html).toContain('<th class="num">2027 (Provisional)</th>');
      expect(html).toContain('31% provisionally under Financial Resolution No. 3 until the Finance (No. 2) Bill 2026 is enacted.');
      for (const out of [html, client]) {
        expect(out).toContain('33% Fallback Difference');
        expect(out).not.toContain('33% Comparison Difference');
      }
    }
  });

  it.each([false, true])('prints matching labels when enacted is %s', (enacted) => {
    const pack = make();
    const html = renderWorkingPaperHtml({ ...pack, cgt: { ...pack.cgt, billEnacted: enacted } });
    const labels = workingPaperStatusLabels(enacted);
    for (const label of [labels.year2027, labels.difference, labels.decCgt, labels.printCgt33, labels.status]) {
      expect(html).toContain(label);
    }
    expect(labels.year2027).toBe(enacted ? '2027' : '2027 (Provisional)');
  });
});
