import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Refund policy", alternates: { canonical: "/refunds" } };

// DRAFT: confirm the refund window you actually want to offer.
export default function Refunds() {
  return (
    <LegalPage title="Refund policy" updated="December 2026">
      <p>We want you to be happy with Postgun Pro. The free plan lets you try the service before paying.</p>
      <h2>Monthly subscriptions</h2>
      <p>Cancel any time from the Billing page. You keep Pro until the end of the period you paid for and aren&apos;t charged again. If you were charged by mistake or never used the service in that period, contact us within 7 days of the charge for a refund.</p>
      <h2>Lifetime plan</h2>
      <p>If the lifetime plan doesn&apos;t work for you, ask within 14 days of purchase for a full refund. Refunding a lifetime purchase ends your Pro access.</p>
      <h2>How to ask</h2>
      <p>Contact us through <a href="https://www.codextech.org" className="font-semibold text-brand-600 underline">codextech.org</a> with the email of your Postgun account. Refunds go back to the original PayPal payment.</p>
    </LegalPage>
  );
}
