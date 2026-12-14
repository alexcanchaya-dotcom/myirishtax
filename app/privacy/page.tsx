import { LegalArticle } from '@/components/LegalArticle';
import Link from 'next/link';
import { pageMeta } from '@/lib/pageMeta';

export const metadata = pageMeta({
  title: 'Privacy Policy | MyIrishTax',
  description:
    'How MyIrishTax handles calculator figures, accounts, and contact email. We do not sell your data.',
  path: '/privacy',
});

export default function PrivacyPage() {
  return (
    <LegalArticle badge="Privacy" title="Privacy Policy">
      <p>Last updated: December 2026</p>
      <p>
        MyIrishTax provides free Irish tax calculators. This page explains what happens to
        information you enter. Company registration details are available on request.
      </p>

      <h2 className="text-lg font-semibold text-gray-900">Calculator figures</h2>
      <p>
        The free PAYE take-home estimate is worked out in your browser. Contractor and some other
        tools send the numbers you type (income, credits, tax year, and similar fields) to our
        website so we can return a result. Those figures leave your device. We use them to compute
        the estimate. We do not use calculator figures to identify you, and we do not sell them.
      </p>
      <p>
        If you sign in and save a calculation, that saved record is stored on your account so you
        can open it later.
      </p>

      <h2 className="text-lg font-semibold text-gray-900">Accounts and contact</h2>
      <p>
        If you create an account we store the email and name you provide so you can sign in. If
        you email us, we keep the message long enough to reply.
      </p>

      <h2 className="text-lg font-semibold text-gray-900">Analytics</h2>
      <p>
        We use Vercel Web Analytics to count page views. It is cookieless and anonymous: it does
        not set cookies, does not identify you, and only gives us aggregated numbers such as page
        views, referring sites, country, and device type. We do not run advertising trackers unless
        you choose to allow them, as described under Advertising below.
      </p>

      <h2 className="text-lg font-semibold text-gray-900">Advertising and your cookie choice</h2>
      <p>
        MyIrishTax may show ads from Google AdSense. This is optional and may be switched off at any
        time. If it is switched on, the site first asks you to choose between Accept and Reject
        non-essential. Both choices have equal prominence. Until you accept, no Google advertising
        script is loaded and no advertising cookies are set. If you accept, Google and its advertising
        partners may use cookies and similar identifiers on your device to show and measure ads, and
        your browser sends them information such as your IP address and the page you are on. Google
        explains how it uses this data at{' '}
        <a
          href="https://policies.google.com/technologies/ads"
          className="text-brand-600 hover:underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          policies.google.com/technologies/ads
        </a>
        . If you reject, no ad cookies are used and the calculators work the same.
      </p>
      <p>
        Your choice is saved in your browser (local storage), not on our servers. You can change or
        withdraw it at any time with Cookie settings in the footer. Ads are never shown on the legal,
        sign-in or account pages.
      </p>

      <h2 className="text-lg font-semibold text-gray-900">Cookies</h2>
      <p>
        Essential cookies are used to keep you signed in. Optional advertising cookies are used only if
        you accept them. See the{' '}
        <Link href="/cookies" className="text-brand-600 hover:underline">
          Cookie Policy
        </Link>
        .
      </p>

      <h2 className="text-lg font-semibold text-gray-900">Your rights</h2>
      <p>
        You may ask for a copy of account data we hold, or ask us to correct or delete it. Email{' '}
        <a href="mailto:support@myirishtax.com" className="text-brand-600 hover:underline">
          support@myirishtax.com
        </a>
        .
      </p>

      <h2 className="text-lg font-semibold text-gray-900">Contact</h2>
      <p>
        MyIrishTax —{' '}
        <a href="mailto:support@myirishtax.com" className="text-brand-600 hover:underline">
          support@myirishtax.com
        </a>
        . Registered company details on request.
      </p>
    </LegalArticle>
  );
}
