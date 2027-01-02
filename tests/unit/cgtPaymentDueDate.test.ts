import { readFileSync } from 'fs';
import { join } from 'path';
import {
  cgtPaymentDueDate,
  cgtPaymentDueDatesForTaxYear,
  cgtRateForDisposal,
  formatIrishDate,
} from '../../lib/taxEngine/cgtRate';

// Revenue: disposals 1 Jan to 30 Nov are paid by 15 Dec the same year;
// disposals 1 to 31 Dec are paid by 31 Jan the next year.
describe('cgtPaymentDueDate', () => {
  it('30 November: due 15 December the same year', () => {
    expect(cgtPaymentDueDate('2026-11-30')).toEqual({ dueDate: '2026-12-15', period: 'initial' });
  });

  it('1 December: due 31 January the next year', () => {
    expect(cgtPaymentDueDate('2026-12-01')).toEqual({ dueDate: '2027-01-31', period: 'later' });
  });

  it('31 December: due 31 January the next year', () => {
    expect(cgtPaymentDueDate('2026-12-31')).toEqual({ dueDate: '2027-01-31', period: 'later' });
  });

  it('1 January: due 15 December the same year', () => {
    expect(cgtPaymentDueDate('2026-01-01')).toEqual({ dueDate: '2026-12-15', period: 'initial' });
  });

  it('uses the Irish calendar day for timestamps around the 30 Nov / 1 Dec boundary', () => {
    // 23:30 UTC on 30 Nov is 23:30 in Dublin (GMT): still November.
    expect(cgtPaymentDueDate('2026-11-30T23:30:00Z')?.dueDate).toBe('2026-12-15');
    // 00:30 UTC on 1 Dec is 00:30 in Dublin: December.
    expect(cgtPaymentDueDate('2026-12-01T00:30:00Z')?.dueDate).toBe('2027-01-31');
  });

  it('handles leap years', () => {
    expect(cgtPaymentDueDate('2024-02-29')).toEqual({ dueDate: '2024-12-15', period: 'initial' });
    expect(cgtPaymentDueDate('2028-02-29')).toEqual({ dueDate: '2028-12-15', period: 'initial' });
    expect(cgtPaymentDueDate('2027-12-31')).toEqual({ dueDate: '2028-01-31', period: 'later' });
    // 29 Feb in a non-leap year is not a real date.
    expect(cgtPaymentDueDate('2027-02-29')).toBeNull();
  });

  it('returns null with no usable date', () => {
    expect(cgtPaymentDueDate(undefined)).toBeNull();
    expect(cgtPaymentDueDate('')).toBeNull();
    expect(cgtPaymentDueDate('not a date')).toBeNull();
  });
});

describe('cgtPaymentDueDatesForTaxYear and formatIrishDate', () => {
  it('gives both deadlines for tax year 2026', () => {
    const due = cgtPaymentDueDatesForTaxYear(2026);
    expect(due).toEqual({ janToNov: '2026-12-15', december: '2027-01-31' });
    expect(formatIrishDate(due.janToNov)).toBe('15 December 2026');
    expect(formatIrishDate(due.december)).toBe('31 January 2027');
  });
});

describe('rate by disposal date (6/7 Oct 2026 boundary)', () => {
  it('is 33% on 6 Oct 2026 and 31% on 7 Oct 2026', () => {
    expect(cgtRateForDisposal('2026-10-06')).toBe(0.33);
    expect(cgtRateForDisposal('2026-10-07')).toBe(0.31);
  });
});

describe('/portfolio deadline text', () => {
  const page = readFileSync(join(__dirname, '..', '..', 'app/portfolio/page.tsx'), 'utf8');

  it('no longer shows a flat 15 December deadline for every disposal', () => {
    expect(page).not.toMatch(/CGT due by 15 December \{selectedYear\}/);
  });

  it('uses the shared deadline helper for the selected tax year', () => {
    const wording = readFileSync(join(__dirname, '..', '..', 'lib/deadlineWording-new-version.ts'), 'utf8');
    expect(wording).toContain('cgtPaymentDueDatesForTaxYear(taxYear)');
    expect(page).toContain('<PortfolioCgtDeadline taxYear={taxYear} />');
    expect(page).toContain('{cgtDeadlineText(selectedYear)}');
    expect(wording).toContain('formatIrishDate(due.december)');
  });

  it('does not hardcode a CGT rate', () => {
    expect(page).not.toMatch(/\b(33|31)%/);
  });
});
