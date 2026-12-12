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
        an account. We do not run advertising or analytics cookies unless that is clearly turned on
        later and you agree.
      </p>

      <h2 className="text-lg font-semibold text-gray-900">What we use today</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <strong>Essential:</strong> session cookies for sign-in and security.
        </li>
        <li>
          <strong>Optional analytics or ads:</strong> not active on this app unless separately
          enabled.
        </li>
        <li>
          <strong>Google Analytics 4 (optional):</strong> not active unless MyIrishTax switches it on. If it is
          switched on, it sets analytics cookies (names starting with _ga) only after you accept optional cookies
          in the cookie banner. Until you accept, and if you reject, no Google Analytics script is loaded and no
          analytics cookies are set. You can change or withdraw your choice at any time with Cookie settings in
          the footer.
        </li>
      </ul>

      <h2 className="text-lg font-semibold text-gray-900">Managing cookies</h2>
      <p>
        You can delete cookies in your browser settings. Blocking essential cookies may stop sign-in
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
