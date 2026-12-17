import { cgtFunnelCopy, cgtFunnelFor } from '../../lib/billing/cgtDeadlines';

const due = (day: string) => cgtFunnelFor(day)!.deadlines.map((d) => d.dueDate);
const phase = (day: string) => cgtFunnelFor(day)!.phase;

// Revenue: disposals 1 Jan to 30 Nov are paid by 15 Dec the same year; December disposals by 31 Jan next year.
describe('cgtFunnelFor: the year in order', () => {
  it('before 15 December (12 Dec 2026): 15 Dec 2026 first, then 31 Jan 2027 for December disposals', () => {
    const f = cgtFunnelFor('2026-12-12')!;
    expect(f.phase).toBe('before-dec-15');
    expect(f.deadlines).toEqual([
      { dueDate: '2026-12-15', label: '15 December 2026', disposals: '1 January to 30 November 2026' },
      { dueDate: '2027-01-31', label: '31 January 2027', disposals: 'December 2026' },
    ]);
  });

  it('on 15 December 2026 the 15 December date still applies', () => {
    expect(phase('2026-12-15')).toBe('before-dec-15');
    expect(due('2026-12-15')).toEqual(['2026-12-15', '2027-01-31']);
  });

  it('after 15 December (16 Dec 2026, 31 Dec 2026): only 31 Jan 2027 for December disposals', () => {
    for (const day of ['2026-12-16', '2026-12-20', '2026-12-31']) {
      const f = cgtFunnelFor(day)!;
      expect(f.phase).toBe('after-dec-15');
      expect(f.deadlines).toEqual([{ dueDate: '2027-01-31', label: '31 January 2027', disposals: 'December 2026' }]);
    }
  });

  it("in January (1, 10 and 31 Jan 2027): 31 Jan 2027 for last year's December disposals", () => {
    for (const day of ['2027-01-01', '2027-01-10', '2027-01-31']) {
      const f = cgtFunnelFor(day)!;
      expect(f.phase).toBe('january');
      expect(f.deadlines).toEqual([{ dueDate: '2027-01-31', label: '31 January 2027', disposals: 'December 2026' }]);
    }
  });

  it('after 31 January (1 Feb 2027) it resets to the new year: 15 Dec 2027 and 31 Jan 2028', () => {
    const f = cgtFunnelFor('2027-02-01')!;
    expect(f.phase).toBe('before-dec-15');
    expect(f.deadlines.map((d) => d.dueDate)).toEqual(['2027-12-15', '2028-01-31']);
    expect(due('2027-06-15')).toEqual(['2027-12-15', '2028-01-31']);
    expect(due('2027-12-12')).toEqual(['2027-12-15', '2028-01-31']);
  });

  it('1 January 2026 covers December 2025', () => {
    expect(cgtFunnelFor('2026-01-01')!.deadlines).toEqual([{ dueDate: '2026-01-31', label: '31 January 2026', disposals: 'December 2025' }]);
  });

  it('runs on through leap years and year ends', () => {
    expect(phase('2028-01-31')).toBe('january');
    expect(phase('2028-02-01')).toBe('before-dec-15');
    expect(phase('2028-02-29')).toBe('before-dec-15');
    expect(due('2028-12-31')).toEqual(['2029-01-31']);
    expect(due('2029-01-05')).toEqual(['2029-01-31']);
  });
});

describe('cgtFunnelFor: Irish calendar day from a clock time', () => {
  it('uses the Irish day, not UTC', () => {
    // Winter: Dublin is on UTC.
    expect(phase('2026-12-15T23:59:59Z')).toBe('before-dec-15');
    expect(phase('2026-12-16T00:00:00Z')).toBe('after-dec-15');
    expect(phase('2027-01-31T23:59:59Z')).toBe('january');
    expect(phase('2027-02-01T00:00:00Z')).toBe('before-dec-15');
    // Summer: 23:30 UTC on 31 July is 00:30 on 1 August in Dublin.
    expect(cgtFunnelFor('2027-07-31T23:30:00Z')!.irishDay).toBe('2027-08-01');
    expect(cgtFunnelFor('2027-01-31T23:30:00-05:00')!.irishDay).toBe('2027-02-01');
  });

  it('accepts a Date or a number', () => {
    expect(cgtFunnelFor(new Date('2026-12-12T12:00:00Z'))!.phase).toBe('before-dec-15');
    expect(cgtFunnelFor(Date.UTC(2026, 11, 31, 12))!.phase).toBe('after-dec-15');
    expect(cgtFunnelFor(new Date('2027-01-10T09:00:00Z'))!.phase).toBe('january');
  });

  it('returns null for anything that is not a real date', () => {
    expect(cgtFunnelFor('not a date')).toBeNull();
    expect(cgtFunnelFor('')).toBeNull();
    expect(cgtFunnelFor('2026-02-30')).toBeNull();
    expect(cgtFunnelFor('2027-02-29')).toBeNull();
    expect(cgtFunnelFor(new Date(NaN))).toBeNull();
    expect(cgtFunnelFor(NaN)).toBeNull();
  });
});

describe('cgtFunnelCopy', () => {
  it('before 15 December: both dates', () => {
    expect(cgtFunnelCopy(cgtFunnelFor('2026-12-12')!)).toBe(
      'CGT on disposals from 1 January to 30 November 2026 is due by 15 December 2026. CGT on disposals in December 2026 is due by 31 January 2027.',
    );
  });

  it('after 15 December: says the date has passed and gives 31 January', () => {
    expect(cgtFunnelCopy(cgtFunnelFor('2026-12-16')!)).toBe(
      'The 15 December 2026 payment date has passed. CGT on disposals in December 2026 is due by 31 January 2027.',
    );
  });

  it('in January: December of last year, due this 31 January', () => {
    expect(cgtFunnelCopy(cgtFunnelFor('2027-01-10')!)).toBe('CGT on disposals in December 2026 is due by 31 January 2027.');
  });

  it('never uses countdowns, pressure, numbers of days, statistics or accountant wording', () => {
    const days = ['2026-02-01', '2026-12-12', '2026-12-15', '2026-12-16', '2026-12-31', '2027-01-01', '2027-01-31'];
    for (const day of days) {
      const text = cgtFunnelCopy(cgtFunnelFor(day)!);
      expect(text).not.toMatch(/days? (left|to go|remaining)|hurry|last chance|deadline looms|don't miss|urgent|penalt|accountant|ACCA|reviewed|%|guarantee/i);
    }
  });
});
