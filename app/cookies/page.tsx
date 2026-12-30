import { LegalArticle } from '@/components/LegalArticle';
import Link from 'next/link';
import { pageMeta } from '@/lib/pageMeta';

export const metadata = pageMeta({
  title: 'Cookie Policy | MyIrishTax',
  description:
    'Cookies used by MyIrishTax and how to manage them.',
  path: '/cookies',
});

export default function CookiesPage() {
  return (
    <LegalArticle badge="Cookies" title="Cookie Policy">
      <p>Last updated: December 2026</p>
      <p>
        We use cookies that are needed to run the site, such as keeping you signed in if you create
        an account. We only use advertising cookies if advertising is switched on and you accept them.
      </p>

      <h2 className="text-lg font-semibold text-gray-900">What we use today</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <strong>Essential:</strong> session cookies for sign-in and security.
        </li>
        <li>
          <strong>Analytics:</strong> Vercel Web Analytics counts page views without cookies and
          without identifying you.
        </li>
        <li>
          <strong>Advertising (optional):</strong> if Google AdSense is switched on, Google and its
          partners may set advertising cookies. This happens only after you press Accept. Until
          then, and if you press Reject non-essential, no advertising cookies are set and no Google
          advertising script is loaded.
        </li>
      </ul>

      <h2 className="text-lg font-semibold text-gray-900">Your choice</h2>
      <p>
        When advertising is on, a banner asks you to Accept or Reject non-essential cookies, with
        equal prominence. Your choice is saved in your browser. You can change or withdraw it at any
        time with Cookie settings in the footer. Rejecting after you accepted stops further ad
        requests, and reloading the page clears any ad script already loaded. Ads are never shown on
        the legal, sign-in or account pages.
      </p>

      <h2 className="text-lg font-semibold text-gray-900">Managing cookies</h2>
      <p>
        You can also delete cookies in your browser settings. Blocking essential cookies may stop sign-in
        from working. See also our{' '}
        <Link href="/privacy" className="text-brand-600 hover:underline">
          Privacy Policy
        </Link>
        .
      </p>

      <h2 className="text-lg font-semibold text-gray-900">Contact</h2>
      <p>
        <a href="mailto:support@myirishtax.com" className="text-brand-600 hover:underline">
          support@myirishtax.com
        </a>
      </p>
    </LegalArticle>
  );
}
