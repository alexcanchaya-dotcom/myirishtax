"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Crown, Sparkles, Loader2 } from "lucide-react";
import { isStripeCheckoutEnabled } from "@/lib/config/payments";
import { openBillingPortal, startCheckout } from "@/lib/billing/client";

export default function SubscriptionPage() {
  const { data: session, status, update } = useSession();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  // Stripe sends people back here with ?checkout=success or ?checkout=cancelled. The banners only show once the
  // session has loaded, so the first server and browser renders match.
  const [returned] = useState<string | null>(() =>
    typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("checkout")
  );

  // After a successful payment, re-read the plan from the database (the webhook may take a moment).
  useEffect(() => {
    if (returned !== "success" || status !== "authenticated") return;
    update();
    const t = setTimeout(() => update(), 5000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returned, status]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login");
    }
  }, [status, router]);

  const handleUpgrade = async (plan: "premium" | "professional") => {
    setMessage(null);
    setIsLoading(plan);
    const result = await startCheckout(plan);
    if ("url" in result) {
      window.location.href = result.url;
      return;
    }
    setMessage({ kind: "error", text: result.error });
    setIsLoading(null);
  };

  const handleManageSubscription = async () => {
    setMessage(null);
    setIsLoading("portal");
    const result = await openBillingPortal();
    if ("url" in result) {
      window.location.href = result.url;
      return;
    }
    setMessage({ kind: "error", text: result.error });
    setIsLoading(null);
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const currentTier = session.user.subscriptionTier;
  const paymentsOn = isStripeCheckoutEnabled();

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Choose Your Plan
          </h1>
          <p className="text-xl text-gray-600">
            Get the tools you need to manage your Irish taxes
          </p>
        </div>

        {returned === "success" && (
          <p role="status" className="mx-auto mb-6 max-w-3xl rounded-lg border border-green-200 bg-green-50 p-4 text-center text-sm text-green-800">
            Thanks. Your plan updates as soon as Stripe confirms the payment. If it still shows Free in a minute,
            refresh the page.
          </p>
        )}
        {returned === "cancelled" && (
          <p role="status" className="mx-auto mb-6 max-w-3xl rounded-lg border border-gray-200 bg-white p-4 text-center text-sm text-gray-700">
            Checkout was cancelled. You have not been charged.
          </p>
        )}
        {message && (
          <p
            role="alert"
            className="mx-auto mb-6 max-w-3xl rounded-lg border border-red-200 bg-red-50 p-4 text-center text-sm text-red-800"
          >
            {message.text}
          </p>
        )}

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {/* Free Plan */}
          <div className="bg-white rounded-lg shadow-sm p-8 border-2 border-gray-200">
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Free</h3>
            <div className="mb-6">
              <span className="text-4xl font-bold text-gray-900">€0</span>
              <span className="text-gray-600">/month</span>
            </div>

            <ul className="space-y-3 mb-8">
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-700">
                  Basic PAYE calculator
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-700">Current year only</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-700">
                  View results on screen
                </span>
              </li>
            </ul>

            {currentTier === "FREE" ? (
              <button
                disabled
                className="w-full py-3 px-4 bg-gray-300 text-gray-600 rounded-lg font-medium cursor-not-allowed"
              >
                Current Plan
              </button>
            ) : (
              <button
                onClick={handleManageSubscription}
                className="w-full py-3 px-4 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
              >
                Downgrade
              </button>
            )}
          </div>

          {/* Premium Plan */}
          <div className="bg-white rounded-lg shadow-lg p-8 border-2 border-blue-500 relative">
            <div className="absolute top-0 left-1/2 hidden -translate-x-1/2 -translate-y-1/2">
              <span className="rounded-full bg-brand-600 px-4 py-1 text-sm font-medium text-white">
                Optional
              </span>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-6 w-6 text-blue-600" />
              <h3 className="text-2xl font-bold text-gray-900">Premium</h3>
            </div>
            <div className="mb-6">
              <span className="text-4xl font-bold text-gray-900">€9.99</span>
              <span className="text-gray-600">/month</span>
              <p className="text-sm text-gray-600 mt-1">or €79/year (save 34%)</p>
            </div>

            <ul className="space-y-3 mb-8">
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-700">
                  All tax years (2023-2026)
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-700">PDF exports</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-700">
                  Redundancy calculator
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-700">
                  Rental income calculator
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-700">
                  Contractor calculator
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-700">
                  Save up to 10 calculations
                </span>
              </li>
            </ul>

            {currentTier === "PREMIUM" ? (
              <button
                onClick={handleManageSubscription}
                className="w-full py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
              >
                Manage Subscription
              </button>
            ) : (
              <button
                onClick={() => handleUpgrade("premium")}
                disabled={!paymentsOn || isLoading === "premium"}
                className="w-full py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {!paymentsOn ? (
                  "Payments not available yet"
                ) : isLoading === "premium" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  "Upgrade to Premium"
                )}
              </button>
            )}
          </div>

          {/* Professional Plan */}
          <div className="rounded-2xl border border-line bg-white p-8">
            <div className="flex items-center gap-2 mb-2">
              <Crown className="h-6 w-6 text-purple-600" />
              <h3 className="text-2xl font-bold text-gray-900">Professional</h3>
            </div>
            <div className="mb-6">
              <span className="text-4xl font-bold text-gray-900">€24.99</span>
              <span className="text-gray-600">/month</span>
              <p className="text-sm text-gray-600 mt-1">
                or €199/year (save 33%)
              </p>
            </div>

            <ul className="space-y-3 mb-8">
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-purple-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm font-medium text-gray-700">
                  Everything in Premium, plus:
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-purple-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-700">
                  AI tax assistant
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-purple-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-700">
                  CSV transaction imports
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-purple-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-700">
                  Full tax return computation
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-purple-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-700">
                  Unlimited saved calculations
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-5 w-5 text-purple-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-700">Priority support</span>
              </li>
            </ul>

            {currentTier === "PROFESSIONAL" ? (
              <button
                onClick={handleManageSubscription}
                className="w-full rounded-lg bg-brand-600 px-4 py-3 font-medium text-white hover:bg-brand-700"
              >
                Manage Subscription
              </button>
            ) : (
              <button
                onClick={() => handleUpgrade("professional")}
                disabled={!paymentsOn || isLoading === "professional"}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-3 font-medium text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {!paymentsOn ? (
                  "Payments not available yet"
                ) : isLoading === "professional" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  "Upgrade to Professional"
                )}
              </button>
            )}
          </div>
        </div>

        <div className="mt-12 text-center">
          <p className="text-gray-600 mb-4">
            All plans include a 7-day money-back guarantee. Cancel anytime.
          </p>
          <p className="text-sm text-gray-500">
            Need help choosing? Contact us at support@myirishtax.com
          </p>
        </div>
      </div>
    </div>
  );
}
