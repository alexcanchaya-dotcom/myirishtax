/**
 * Saved-calculation rules, in one place so the API route and the browser agree. These are the limits that already
 * existed in app/api/calculations/save/route.ts and lib/hooks/useSubscription.ts, not new ones:
 *   - a signed-in user on the FREE tier, or whose subscription is not "active", cannot save (403);
 *   - PREMIUM can keep up to 10 saved calculations, PROFESSIONAL up to 999 (400 once reached).
 * Imported CGT trades (type INVESTMENT_IMPORT) are not "saved calculations" and do not count towards the limit.
 * Added with this change: type "CGT", and a size cap so one row cannot hold an unbounded document.
 */
export const SAVE_TYPES = ['PAYE', 'REDUNDANCY', 'RENTAL', 'CONTRACTOR', 'FULL_RETURN', 'CGT'] as const;
export type SaveType = (typeof SAVE_TYPES)[number];

export const IMPORT_TYPE = 'INVESTMENT_IMPORT';
export const MAX_SAVED_PREMIUM = 10;
export const MAX_SAVED_PROFESSIONAL = 999;
/** Largest JSON document (in characters) that one saved calculation may hold. */
export const MAX_SAVED_DATA_CHARS = 50_000;

export function maxSavedFor(tier: string | null | undefined): number {
  return tier === 'PROFESSIONAL' ? MAX_SAVED_PROFESSIONAL : MAX_SAVED_PREMIUM;
}

/** True if this plan may save at all (not FREE, and the subscription is active). */
export function canSaveCalculations(tier: string | null | undefined, status: string | null | undefined): boolean {
  return Boolean(tier) && tier !== 'FREE' && status === 'active';
}

export type SaveDecision = { ok: true } | { ok: false; status: 403 | 400 | 413; error: string };

export function saveDecision(input: {
  tier: string | null | undefined;
  status: string | null | undefined;
  existingCount: number;
  dataChars: number;
}): SaveDecision {
  if (!canSaveCalculations(input.tier, input.status)) {
    return { ok: false, status: 403, error: 'Premium subscription required' };
  }
  const max = maxSavedFor(input.tier);
  if (input.existingCount >= max) {
    return { ok: false, status: 400, error: `Maximum of ${max} saved calculations reached` };
  }
  if (input.dataChars > MAX_SAVED_DATA_CHARS) {
    return { ok: false, status: 413, error: 'This calculation is too large to save' };
  }
  return { ok: true };
}
