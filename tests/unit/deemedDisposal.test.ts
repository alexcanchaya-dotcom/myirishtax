import fs from 'fs';
import path from 'path';
import { projectDeemedDisposal, DEEMED_DISPOSAL_RATE } from '../../lib/deemedDisposal';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

describe('deemed disposal calculator', () => {
  it('uses the enacted 38% rate, not the proposed 35%', () => {
    expect(DEEMED_DISPOSAL_RATE).toBe(0.38);
  });

  it('matches the exit-tax page example: €20,000 → €30,000 at year 8 = €3,800 deemed tax', () => {
    const g = (Math.pow(1.5, 1 / 8) - 1) * 100;
    const r = projectDeemedDisposal(20000, g, 8);
    expect(r.events).toHaveLength(0); // sold at year 8: a sale, not a deemed disposal
    expect(r.taxOnSale).toBeCloseTo(3800, 6);
    const r2 = projectDeemedDisposal(20000, g, 9);
    expect(r2.events).toHaveLength(1);
    expect(r2.events[0].gain).toBeCloseTo(10000, 6);
    expect(r2.events[0].tax).toBeCloseTo(3800, 6);
  });

  it('20 years at 5%: two deemed disposals, credit at sale, totals reconcile', () => {
    const r = projectDeemedDisposal(20000, 5, 20);
    expect(r.events.map((e) => e.year)).toEqual([8, 16]);
    const v8 = 20000 * 1.05 ** 8, v16 = 20000 * 1.05 ** 16, v20 = 20000 * 1.05 ** 20;
    expect(r.events[0].tax).toBeCloseTo((v8 - 20000) * 0.38, 6);
    expect(r.events[1].tax).toBeCloseTo((v16 - v8) * 0.38, 6);
    expect(r.taxOnSale).toBeCloseTo((v20 - 20000) * 0.38, 6);
    expect(r.taxDueAtSale).toBeCloseTo((v20 - v16) * 0.38, 6);
    expect(r.possibleRefund).toBe(0);
    expect(r.totalTax).toBeCloseTo(r.taxOnSale, 6);
    expect(r.afterTax).toBeCloseTo(v20 - r.taxOnSale, 6);
  });

  it('a falling fund has no gain and no tax', () => {
    const r = projectDeemedDisposal(10000, -5, 10);
    expect(r.events[0].gain).toBe(0);
    expect(r.deemedTaxPaid).toBe(0);
    expect(r.totalGain).toBe(0);
    expect(r.taxDueAtSale).toBe(0);
  });

  it('bad inputs become 0 and years are capped', () => {
    const r = projectDeemedDisposal(Number.NaN, Number.NaN, 500);
    expect(r.finalValue).toBe(0);
    expect(r.events.length).toBeLessThanOrEqual(8);
  });

  it('page wiring: meta, trust strip, related box, sitemap, menu, footer, link from exit-tax guide; no accountant wording', () => {
    const page = read('app/deemed-disposal-calculator/page.tsx');
    const client = read('app/deemed-disposal-calculator/DeemedDisposalClient.tsx');
    expect(page).toContain("path: '/deemed-disposal-calculator'");
    expect(client).toContain('<TrustStrip');
    expect(client).toContain('<RelatedCalculators current="deemed-disposal" />');
    expect(client).not.toContain('type="number"');
    expect(client + page).not.toMatch(/accountant|\bACCA\b/i);
    expect(client).toContain('not law yet');
    expect(read('app/sitemap.ts')).toContain("'/deemed-disposal-calculator': '2026-12-04'");
    expect(read('components/NavBar.tsx')).toContain("href: '/deemed-disposal-calculator'");
    expect(read('app/layout.tsx')).toContain('href="/deemed-disposal-calculator"');
    expect(read('app/exit-tax-ireland/page.tsx')).toContain('href="/deemed-disposal-calculator"');
  });
});
