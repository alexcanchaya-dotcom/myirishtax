import fs from 'fs';
import path from 'path';
import { pageMeta } from '../../lib/pageMeta';
import { calculateHelpToBuy, HTB_CAPS, HTB_MAX_PURCHASE_VALUE } from '../../lib/helpToBuy';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');
const OLD = '23-jul-2020-to-6-oct-2026' as const;
const NEW = 'from-7-oct-2026' as const;

describe('Help to Buy', () => {
  it('uses Revenue limits: €35,000 from 7 Oct 2026, €30,000 before, €500,000 maximum price', () => {
    expect(HTB_CAPS[NEW]).toBe(35_000);
    expect(HTB_CAPS[OLD]).toBe(30_000);
    expect(HTB_MAX_PURCHASE_VALUE).toBe(500_000);
  });

  it('Revenue TDM Example 12.1: €250,000 home, €26,600 tax → €25,000 (10% of price)', () => {
    const r = calculateHelpToBuy({ purchaseValue: 250_000, incomeTaxPaid: 26_600, dirtPaid: 0, period: OLD });
    expect(r.refund).toBe(25_000);
    expect(r.limitedBy).toBe('ten-percent');
  });

  it('Revenue TDM Example 12.2: €400,000 home, €71,600 tax → €30,000 cap (old period)', () => {
    const r = calculateHelpToBuy({ purchaseValue: 400_000, incomeTaxPaid: 71_600, dirtPaid: 0, period: OLD });
    expect(r.tenPercent).toBe(40_000);
    expect(r.refund).toBe(30_000);
    expect(r.limitedBy).toBe('cap');
  });

  it('Revenue TDM Example 12.3: €680,000 home does not qualify', () => {
    const r = calculateHelpToBuy({ purchaseValue: 680_000, incomeTaxPaid: 50_000, dirtPaid: 0, period: OLD });
    expect(r.eligibleByPrice).toBe(false);
    expect(r.refund).toBe(0);
    expect(r.limitedBy).toBe('none');
  });

  it('Revenue TDM Example 12.7: €500,000 home, €51,000 tax → €30,000 (old period)', () => {
    const r = calculateHelpToBuy({ purchaseValue: 500_000, incomeTaxPaid: 51_000, dirtPaid: 0, period: OLD });
    expect(r.eligibleByPrice).toBe(true);
    expect(r.refund).toBe(30_000);
  });

  it('Revenue TDM Example 13.1: Income Tax €15,900 then DIRT €3,800 → €19,700', () => {
    const r = calculateHelpToBuy({ purchaseValue: 500_000, incomeTaxPaid: 15_900, dirtPaid: 3_800, period: OLD });
    expect(r.fromIncomeTax).toBe(15_900);
    expect(r.fromDirt).toBe(3_800);
    expect(r.refund).toBe(19_700);
    expect(r.limitedBy).toBe('tax-paid');
    // Same result under the €35,000 limit because tax paid is the lower figure.
    expect(calculateHelpToBuy({ purchaseValue: 500_000, incomeTaxPaid: 15_900, dirtPaid: 3_800, period: NEW }).refund).toBe(19_700);
  });

  it('Revenue TDM Example 13.2: €450,000 home, €32,000 tax + €2,200 DIRT → €30,000 from Income Tax alone', () => {
    // Revenue's table: income tax 5,000 + 7,000 + 10,000 + 10,000; DIRT 500 + 500 + 600 + 600; total €34,200.
    const r = calculateHelpToBuy({ purchaseValue: 450_000, incomeTaxPaid: 32_000, dirtPaid: 2_200, period: OLD });
    expect(r.taxAndDirtPaid).toBe(34_200);
    expect(r.fromIncomeTax).toBe(30_000);
    expect(r.fromDirt).toBe(0);
    expect(r.refund).toBe(30_000);
  });

  it('from 7 Oct 2026 the cap is €35,000: €400,000 home, €80,000 tax → €35,000', () => {
    const r = calculateHelpToBuy({ purchaseValue: 400_000, incomeTaxPaid: 80_000, dirtPaid: 0, period: NEW });
    expect(r.tenPercent).toBe(40_000);
    expect(r.refund).toBe(35_000);
    expect(r.limitedBy).toBe('cap');
  });

  it('from 7 Oct 2026 a €500,000 home with plenty of tax gives €35,000, not €50,000', () => {
    const r = calculateHelpToBuy({ purchaseValue: 500_000, incomeTaxPaid: 60_000, dirtPaid: 5_000, period: NEW });
    expect(r.refund).toBe(35_000);
  });

  it('10% of the price limits a cheaper home even under the new cap', () => {
    const r = calculateHelpToBuy({ purchaseValue: 320_000, incomeTaxPaid: 40_000, dirtPaid: 0, period: NEW });
    expect(r.refund).toBe(32_000);
    expect(r.limitedBy).toBe('ten-percent');
  });

  it('€500,000 exactly qualifies and €500,000.01 does not', () => {
    expect(calculateHelpToBuy({ purchaseValue: 500_000, incomeTaxPaid: 100_000, dirtPaid: 0, period: NEW }).eligibleByPrice).toBe(true);
    expect(calculateHelpToBuy({ purchaseValue: 500_000.01, incomeTaxPaid: 100_000, dirtPaid: 0, period: NEW }).refund).toBe(0);
  });

  it('DIRT only counts after Income Tax and only up to the limit', () => {
    const r = calculateHelpToBuy({ purchaseValue: 300_000, incomeTaxPaid: 28_000, dirtPaid: 5_000, period: NEW });
    // limit = min(35,000, 30,000) = 30,000 → 28,000 income tax + 2,000 of the DIRT.
    expect(r.fromIncomeTax).toBe(28_000);
    expect(r.fromDirt).toBe(2_000);
    expect(r.refund).toBe(30_000);
  });

  it('edge cases: 10% equals the cap at €350,000 (new limit), cents are rounded, and each limit is named', () => {
    const tie = calculateHelpToBuy({ purchaseValue: 350_000, incomeTaxPaid: 90_000, dirtPaid: 0, period: NEW });
    expect(tie.tenPercent).toBe(35_000);
    expect(tie.refund).toBe(35_000);
    const cents = calculateHelpToBuy({ purchaseValue: 333_333.33, incomeTaxPaid: 90_000, dirtPaid: 0, period: NEW });
    expect(cents.tenPercent).toBe(33_333.33);
    expect(cents.refund).toBe(33_333.33);
    expect(calculateHelpToBuy({ purchaseValue: 450_000, incomeTaxPaid: 12_345.67, dirtPaid: 0.5, period: NEW }).refund).toBe(12_346.17);
    expect(calculateHelpToBuy({ purchaseValue: 450_000, incomeTaxPaid: 40_000, dirtPaid: 0, period: OLD }).limitedBy).toBe('cap');
    expect(calculateHelpToBuy({ purchaseValue: 200_000, incomeTaxPaid: 40_000, dirtPaid: 0, period: NEW }).limitedBy).toBe('ten-percent');
  });

  it('an unknown period falls back to the current €35,000 cap, and DIRT alone can give a refund', () => {
    const r = calculateHelpToBuy({ purchaseValue: 400_000, incomeTaxPaid: 0, dirtPaid: 3_000, period: 'bad' as never });
    expect(r.cap).toBe(35_000);
    expect(r.fromIncomeTax).toBe(0);
    expect(r.fromDirt).toBe(3_000);
    expect(r.refund).toBe(3_000);
  });

  it('treats zero, negative and non-numeric inputs as 0', () => {
    expect(calculateHelpToBuy({ purchaseValue: 0, incomeTaxPaid: 10_000, dirtPaid: 0, period: NEW }).refund).toBe(0);
    expect(calculateHelpToBuy({ purchaseValue: -5, incomeTaxPaid: 10_000, dirtPaid: 0, period: NEW }).eligibleByPrice).toBe(false);
    const r = calculateHelpToBuy({ purchaseValue: 300_000, incomeTaxPaid: -10, dirtPaid: Number.NaN, period: NEW });
    expect(r.incomeTaxPaid).toBe(0);
    expect(r.dirtPaid).toBe(0);
    expect(r.refund).toBe(0);
    expect(r.limitedBy).toBe('none');
  });

  it('page wiring: meta, OG tags, canonical, trust strip, aria-live, related box, sitemap, menu, footer', () => {
    const page = read('app/help-to-buy-calculator/page.tsx');
    const client = read('app/help-to-buy-calculator/HelpToBuyClient.tsx');
    expect(page).toContain("path: '/help-to-buy-calculator'");
    const meta = pageMeta({ title: 'T', description: 'D', path: '/help-to-buy-calculator' });
    expect(meta.openGraph).toMatchObject({ url: 'https://myirishtax.com/help-to-buy-calculator' });
    expect(meta.alternates).toEqual({ canonical: '/help-to-buy-calculator' });
    expect(client).toContain('<TrustStrip');
    expect(client).toContain('<TaxDisclaimer />');
    expect(client).toContain('aria-live="polite"');
    expect(client).toContain('<RelatedCalculators current="help-to-buy" />');
    expect(client).toContain('What this estimate does not cover');
    expect(read('app/sitemap.ts')).toContain("'/help-to-buy-calculator': '2026-12-07'");
    expect(read('components/RelatedCalculators.tsx')).toContain("href: '/help-to-buy-calculator'");
    expect(read('components/NavBar.tsx')).toContain("href: '/help-to-buy-calculator'");
    expect(read('app/layout.tsx')).toContain('href="/help-to-buy-calculator"');
  });

  it('cites Revenue and the Oireachtas answer, and has no accountant or ACCA wording', () => {
    const client = read('app/help-to-buy-calculator/HelpToBuyClient.tsx');
    const lib = read('lib/helpToBuy.ts');
    expect(client).toContain('https://www.revenue.ie/en/property/help-to-buy-incentive/how-much-can-you-claim.aspx');
    expect(client).toContain('15-01-46.pdf');
    expect(client).toContain('oireachtas.ie');
    expect(lib).toContain('how-much-can-you-claim.aspx');
    expect(client + lib).not.toMatch(/accountant|\bACCA\b/i);
  });
});
