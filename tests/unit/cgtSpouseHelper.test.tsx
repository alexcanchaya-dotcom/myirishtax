import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateSpouseCgt, PERIODS } from '../../lib/cgtSpouseHelper';
import MarriedCoupleCgtHelper from '../../app/capital-gains-tax-calculator/MarriedCoupleCgtHelper';

const base = {
  spouse1: { gain: 0, loss: 0 },
  spouse2: { gain: 0, loss: 0 },
  period: 'december' as const,
  transferLosses: true
};

describe('cgtSpouseHelper', () => {
  it('joint 50/50 asset uses both exemptions (€2,540)', () => {
    const r = calculateSpouseCgt({ ...base, joint: { gain: 10000, loss: 0 } });
    expect(r.combinedExemption).toBe(2540);
    expect(r.spouse1.taxable).toBe(3730);
    expect(r.combinedCgt).toBe(2312.6);
    // single owner: (10000-1270)*31% = 2706.30
    expect(r.savingVsSingleOwner).toBe(393.7);
  });
  it('spouse 2 exemption is not transferred when spouse 2 has no gain', () => {
    const r = calculateSpouseCgt({
      ...base,
      spouse1: { gain: 10000, loss: 0 }
    });
    expect(r.spouse1.exemptionUsed).toBe(1270);
    expect(r.spouse2.exemptionUsed).toBe(0);
    expect(r.spouse2.exemptionUnused).toBe(1270);
    expect(r.spouse1.taxable).toBe(8730);
    expect(r.savingVsSingleOwner).toBeNull();
  });
  it('partial exemption: €500 used, €770 unused and not transferable', () => {
    const r = calculateSpouseCgt({
      ...base,
      spouse1: { gain: 5000, loss: 0 },
      spouse2: { gain: 500, loss: 0 }
    });
    expect(r.spouse2.exemptionUsed).toBe(500);
    expect(r.spouse2.exemptionUnused).toBe(770);
    expect(r.spouse1.exemptionUsed).toBe(1270);
    expect(r.spouse1.taxable).toBe(3730);
  });
  it('s.1028 loss transfer on vs off', () => {
    const inp = {
      ...base,
      spouse1: { gain: 6000, loss: 0 },
      spouse2: { gain: 1000, loss: 4000 }
    };
    const on = calculateSpouseCgt(inp);
    expect(on.spouse2.lossPassedOn).toBe(3000);
    expect(on.spouse1.lossReceived).toBe(3000);
    expect(on.spouse1.taxable).toBe(1730);
    expect(on.spouse2.lossCarriedForward).toBe(0);
    const off = calculateSpouseCgt({ ...inp, transferLosses: false });
    expect(off.spouse1.taxable).toBe(4730);
    expect(off.spouse2.lossCarriedForward).toBe(3000);
    expect(off.combinedCgt).toBeGreaterThan(on.combinedCgt);
  });
  it('rates and deadline wording', () => {
    const g = { ...base, spouse1: { gain: 2270, loss: 0 } };
    expect(calculateSpouseCgt({ ...g, period: 'jan-oct6' }).combinedCgt).toBe(
      330
    );
    expect(calculateSpouseCgt({ ...g, period: 'oct7-nov30' }).combinedCgt).toBe(
      310
    );
    const d = calculateSpouseCgt(g);
    expect(d.provisional).toBe(false);
    expect(d.due).toContain('31 January 2027');
    expect(d.due).toContain('Friday 29 January 2027');
    expect(PERIODS['jan-oct6'].due).toContain('has passed');
  });
  it('SSR renders helper with guardrails', () => {
    const html = renderToStaticMarkup(
      React.createElement(MarriedCoupleCgtHelper)
    );
    expect(html).toContain('married-couple-cgt-helper');
    expect(html).toContain('cannot be transferred');
    expect(html).toContain('31 January 2027');
    const src =
      html +
      fs.readFileSync(
        path.join(__dirname, '../../lib/cgtSpouseHelper.ts'),
        'utf8'
      );
    expect(src).not.toMatch(
      /Aleks|Aleksander|Canchaya|McAllen|ACCA|accountant|Pay by 15 December 2026|760 4985/i
    );
  });
  it('page mounts the helper', () => {
    const p = fs.readFileSync(
      path.join(__dirname, '../../app/capital-gains-tax-calculator/page.tsx'),
      'utf8'
    );
    expect(p).toContain('<MarriedCoupleCgtHelper />');
  });
});
