/**
 * Flag-gated commercial partner slot configuration for MyIrishTax.
 *
 * Strictly OFF by default. Nothing renders unless:
 *   1. NEXT_PUBLIC_SPONSOR_SLOTS_ENABLED === "true"
 *   2. At least one owner-approved PartnerOffer with a valid HTTPS URL exists for the slot.
 *
 * Calculator outputs and editorial guidance remain 100% independent of any partner slot.
 */

export type PartnerSlotId = 'sia-broker' | 'cgt-filing' | 'pension-avc';

export interface PartnerOffer {
  id: string;
  slot: PartnerSlotId;
  partnerName: string;
  headline: string;
  summary: string;
  ctaLabel: string;
  href: string;
  disclosure: string;
}

export const SPONSOR_DISCLOSURE_LABEL =
  'Sponsored — independent of our calculator results';

/**
 * Approved commercial partner offers.
 * Intentionally empty until the site owner signs off on real commercial partners
 * and populates verified HTTPS URLs.
 */
export const APPROVED_PARTNER_OFFERS: readonly PartnerOffer[] = [];

type EnvRecord = Record<string, string | undefined>;

/**
 * Returns true only when NEXT_PUBLIC_SPONSOR_SLOTS_ENABLED is explicitly "true".
 * Strictly false by default.
 */
export function isSponsorSlotsEnabled(env: EnvRecord = process.env): boolean {
  return env.NEXT_PUBLIC_SPONSOR_SLOTS_ENABLED === 'true';
}

function isValidHttpsUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Filters offers to those matching the requested slot with a valid HTTPS destination URL.
 * Defaults to APPROVED_PARTNER_OFFERS (empty until owner approval).
 */
export function getApprovedOffersForSlot(
  slot: PartnerSlotId,
  offers: readonly PartnerOffer[] = APPROVED_PARTNER_OFFERS
): PartnerOffer[] {
  return offers.filter(
    (offer) => offer.slot === slot && isValidHttpsUrl(offer.href)
  );
}
