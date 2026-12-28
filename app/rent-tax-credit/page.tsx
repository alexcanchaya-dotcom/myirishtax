import RentTaxCreditClient from './RentTaxCreditClient';
import { pageMeta } from '@/lib/pageMeta';
import { AffiliateRefundCTA } from '@/components/AffiliateRefundCTA';

export const metadata = pageMeta({
  title: 'Rent tax credit: calculator and how to claim in myAccount | MyIrishTax',
  description:
    'Check your rent tax credit for 2022 to 2027 and claim it in Revenue myAccount. For 2027, up to €1,150, or €2,300 for a jointly assessed couple. Based on published rates; not advice.',
  path: '/rent-tax-credit',
});

export default function Page() {
  return (
    <>
      <RentTaxCreditClient />
      <div className="mx-auto max-w-4xl px-4 pb-12 sm:px-6 empty:hidden">
        <AffiliateRefundCTA page="rent-credit" />
      </div>
    </>
  );
}
