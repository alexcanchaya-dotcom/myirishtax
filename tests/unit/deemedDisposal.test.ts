import fs from 'fs';
import path from 'path';
import { projectDeemedDisposal, deemedEventsFromValues, DEEMED_DISPOSAL_RATE } from '../../lib/deemedDisposal';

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

  it('Revenue TDM 27-01A-02 Appendix I(b) note D: value €8,750, cost €5,489 → gain €3,261, tax €848 at the 26% then in force', () => {
    const g = ((8750 / 5489) ** (1 / 8) - 1) * 100;
    const r = projectDeemedDisposal(5489, g, 9, 0.26);
    expect(r.events).toHaveLength(1);
    expect(r.events[0].value).toBeCloseTo(8750, 6);
    expect(Math.round(r.events[0].gain)).toBe(3261);
    expect(Math.round(r.events[0].tax)).toBe(848);
  });

  it('Revenue TDM 27-01A-02 Appendix I(b) note F: value €9,524, cost €3,585 → gain €5,939, tax €1,544 at 26%', () => {
    const g = ((9524 / 3585) ** (1 / 8) - 1) * 100;
    const r = projectDeemedDisposal(3585, g, 9, 0.26);
    expect(Math.round(r.events[0].gain)).toBe(5939);
    expect(Math.round(r.events[0].tax)).toBe(1544);
  });

  it('later gains run from the original cost; tax paid earlier is credited (TDM 4.4.5, NFG s.739D(2A))', () => {
    const r = projectDeemedDisposal(20000, 5, 20);
    const v8 = 20000 * 1.05 ** 8, v16 = 20000 * 1.05 ** 16;
    expect(r.events[1].gain).toBeCloseTo(v16 - 20000, 6);
    expect(r.events[1].taxBeforeCredit).toBeCloseTo((v16 - 20000) * 0.38, 6);
    expect(r.events[1].credit).toBeCloseTo((v8 - 20000) * 0.38, 6);
    expect(r.events[1].tax).toBeCloseTo((v16 - v8) * 0.38, 6);
    expect(r.deemedTaxPaid).toBeCloseTo((v16 - 20000) * 0.38, 6);
  });

  it('if the fund falls after the first 8-year event, the overpaid tax is repaid at the next one', () => {
    // €20,000 → €30,000 at year 8 (gain 10,000, tax 3,800), then €25,000 at year 16 (gain 5,000 from cost, tax 1,900).
    const ev = deemedEventsFromValues(20000, [{ year: 8, value: 30000 }, { year: 16, value: 25000 }]);
    expect(ev[0].tax).toBeCloseTo(3800, 6);
    expect(ev[1].gain).toBe(5000);
    expect(ev[1].taxBeforeCredit).toBeCloseTo(1900, 6);
    expect(ev[1].credit).toBeCloseTo(3800, 6);
    expect(ev[1].tax).toBeCloseTo(-1900, 6); // repaid
  });

  it('a loss gets no relief: value below cost is a gain of nil, and earlier tax is repaid in full', () => {
    const ev = deemedEventsFromValues(20000, [{ year: 8, value: 30000 }, { year: 16, value: 15000 }, { year: 24, value: 18000 }]);
    expect(ev[1].gain).toBe(0);
    expect(ev[1].tax).toBeCloseTo(-3800, 6);
    expect(ev[2].gain).toBe(0);
    expect(ev[2].tax).toBe(0);
    expect(ev.every((e) => e.taxBeforeCredit >= 0)).toBe(true);
  });

  it('steady fall: no gain, no tax, no refund claim', () => {
    const r = projectDeemedDisposal(10000, -5, 17);
    expect(r.events.map((e) => e.gain)).toEqual([0, 0]);
    expect(r.events.every((e) => e.tax === 0)).toBe(true);
    expect(r.totalGain).toBe(0);
    expect(r.taxOnSale).toBe(0);
    expect(r.possibleRefund).toBe(0);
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
