import CapitalGainsTaxClient from './CapitalGainsTaxClient';
import { CgtProCta } from '@/components/paywall/CgtProCta';
import { pageMeta } from '@/lib/pageMeta';
import { cgtCalcDescription, cgtCalcTitle } from '@/lib/billing/cgtPublicCopy';
import { CgtDocumentTitle } from '@/components/cgt/CgtDocumentTitle';

// Rebuilt at most once an hour, so the title and description follow the Irish day without a redeploy.
export const revalidate = 3600;

export function generateMetadata() {
  const now = new Date();
  return pageMeta({
    title: cgtCalcTitle(now),
    description: cgtCalcDescription(now),
    path: '/capital-gains-tax-calculator',
  });
}

export default function Page() {
  // Hidden unless NEXT_PUBLIC_STRIPE_ENABLED=true.
  return (
    <>
      <CgtDocumentTitle page="calculator" />
      <CapitalGainsTaxClient proNote={<CgtProCta />} />
    </>
  );
}
