import { calculateCgt } from '../../lib/capitalGainsTax';
import {
  MAX_SAVED_DATA_CHARS,
  MAX_SAVED_PREMIUM,
  MAX_SAVED_PROFESSIONAL,
  SAVE_TYPES,
  canSaveCalculations,
  maxSavedFor,
  saveDecision,
} from '../../lib/billing/limits';
import { summariseSaved } from '../../lib/savedCalculations';

const ok = { tier: 'PREMIUM', status: 'active', existingCount: 0, dataChars: 100 };

describe('plan limits for saved calculations (the rules that already existed)', () => {
  it('FREE, or a subscription that is not active, cannot save', () => {
    for (const status of ['inactive', 'cancelled', 'past_due', undefined, null]) {
      expect(saveDecision({ ...ok, status })).toEqual({ ok: false, status: 403, error: 'Premium subscription required' });
    }
    expect(saveDecision({ ...ok, tier: 'FREE' })).toMatchObject({ ok: false, status: 403 });
    expect(saveDecision({ ...ok, tier: undefined })).toMatchObject({ ok: false, status: 403 });
    expect(canSaveCalculations('FREE', 'active')).toBe(false);
    expect(canSaveCalculations('PREMIUM', 'active')).toBe(true);
    expect(canSaveCalculations('PROFESSIONAL', 'active')).toBe(true);
    expect(canSaveCalculations('PROFESSIONAL', 'past_due')).toBe(false);
  });
  it('Premium keeps up to 10, Professional up to 999', () => {
    expect(MAX_SAVED_PREMIUM).toBe(10);
    expect(MAX_SAVED_PROFESSIONAL).toBe(999);
    expect(maxSavedFor('PREMIUM')).toBe(10);
    expect(maxSavedFor('PROFESSIONAL')).toBe(999);
    expect(saveDecision({ ...ok, existingCount: 9 })).toEqual({ ok: true });
    expect(saveDecision({ ...ok, existingCount: 10 })).toEqual({ ok: false, status: 400, error: 'Maximum of 10 saved calculations reached' });
    expect(saveDecision({ ...ok, tier: 'PROFESSIONAL', existingCount: 998 })).toEqual({ ok: true });
    expect(saveDecision({ ...ok, tier: 'PROFESSIONAL', existingCount: 999 })).toMatchObject({ ok: false, status: 400 });
  });
  it('a document over the size cap is refused (new, safety only)', () => {
    expect(saveDecision({ ...ok, dataChars: MAX_SAVED_DATA_CHARS })).toEqual({ ok: true });
    expect(saveDecision({ ...ok, dataChars: MAX_SAVED_DATA_CHARS + 1 })).toMatchObject({ ok: false, status: 413 });
  });
  it('CGT is a saveable type', () => {
    expect(SAVE_TYPES).toContain('CGT');
    expect(SAVE_TYPES).not.toContain('INVESTMENT_IMPORT');
  });
});

describe('saved calculation summary', () => {
  it('summarises a real CGT result', () => {
    const inputs = {
      disposalDate: '2026-11-20',
      proceeds: 380_000,
      acquisitionCost: 130_000,
      enhancementExpenditure: 0,
      acquisitionCosts: 300,
      disposalCosts: 6_390,
      otherGains: 0,
      otherLosses: 0,
      lossesBroughtForward: 0,
    };
    const result = calculateCgt(inputs);
    const rows = summariseSaved('CGT', JSON.parse(JSON.stringify({ inputs, result })));
    const byLabel = Object.fromEntries(rows.map((r) => [r.label, r.value]));
    expect(byLabel['Disposal date']).toBe('2026-11-20');
    expect(byLabel['Rate']).toBe('31% (provisional)');
    expect(byLabel['Pay by']).toBe('2026-12-15');
    expect(byLabel['Capital gains tax']).toMatch(/€/);
  });
  it('handles unsupported and unknown shapes without throwing', () => {
    expect(summariseSaved('CGT', { inputs: {}, result: { supported: false } })).toEqual([{ label: 'Result', value: 'Not available for this date' }]);
    expect(summariseSaved('CGT', null)).toEqual([{ label: 'Result', value: 'Not available for this date' }]);
    expect(summariseSaved('PAYE', { net: 41_234.5, note: 'hello', nested: { a: 1 } })).toEqual([
      { label: 'net', value: expect.stringContaining('€') },
      { label: 'note', value: 'hello' },
    ]);
  });
});
