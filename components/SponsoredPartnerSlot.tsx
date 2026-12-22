import {
  getApprovedOffersForSlot,
  isSponsorSlotsEnabled,
  SPONSOR_DISCLOSURE_LABEL,
  type PartnerOffer,
  type PartnerSlotId
} from '@/lib/monetization';

export interface SponsoredPartnerSlotProps {
  slot: PartnerSlotId;
  offers?: readonly PartnerOffer[];
  enabled?: boolean;
  className?: string;
}

/**
 * Trust-preserving, ASAI/FTC-compliant sponsored partner slot.
 *
 * Returns null whenever the feature flag is off (default) or when no approved
 * offers exist for the slot — guaranteeing zero layout shift and zero placeholder
 * markup in production.
 */
export function SponsoredPartnerSlot({
  slot,
  offers,
  enabled,
  className
}: SponsoredPartnerSlotProps) {
  const isEnabled = enabled ?? isSponsorSlotsEnabled();
  if (!isEnabled) return null;

  const slotOffers = getApprovedOffersForSlot(slot, offers);
  if (slotOffers.length === 0) return null;

  return (
    <aside
      aria-label="Sponsored partner"
      data-partner-slot={slot}
      className={className}
    >
      <div className="rounded-xl border border-line bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <span className="inline-flex items-center rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-brand-700">
            Sponsored partner
          </span>
          <p className="text-xs text-ink-muted">{SPONSOR_DISCLOSURE_LABEL}</p>
        </div>

        <ul className="mt-4 space-y-4">
          {slotOffers.map((offer) => (
            <li
              key={offer.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  {offer.partnerName}
                </p>
                <h3 className="text-base font-semibold text-ink">
                  {offer.headline}
                </h3>
                <p className="text-sm text-ink-muted">{offer.summary}</p>
                {offer.disclosure &&
                  offer.disclosure.trim() !== SPONSOR_DISCLOSURE_LABEL && (
                    <p className="text-xs text-ink-muted">{offer.disclosure}</p>
                  )}
              </div>

              <div className="shrink-0">
                <a
                  href={offer.href}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
                >
                  {offer.ctaLabel}
                </a>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

export default SponsoredPartnerSlot;
