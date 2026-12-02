import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ButtonLink, Card } from "@/components/ui";
import { lifetimeDealAvailable, lifetimeSold } from "@/lib/billing";
import { PLANS, billingEnabled, lifetimeDealLimit } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Postgun is free to self-host. The hosted version has a free plan and a Pro plan, monthly or lifetime.",
  alternates: { canonical: "/pricing" },
};

export default async function PricingPage() {
  // Render per request: the page reads the database (lifetime deals sold) and the billing env,
  // neither of which is available or final at build time.
  await connection();
  if (!billingEnabled()) notFound();
  const lifetime = await lifetimeDealAvailable();
  const left = lifetimeDealLimit() - (await lifetimeSold());
  return (
    <>
      <h1 className="font-wide text-[2rem] leading-[1.05] font-extrabold sm:text-[2.75rem]">Pricing</h1>
      <p className="mt-3 max-w-2xl text-muted">
        You pay Mailgun for the emails themselves. Postgun is the tool on top. Its source code is public, so you can also self-host it for free with no limits.
      </p>
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-wide text-xl font-bold">Free</h2>
          <p className="font-wide mt-1 text-3xl font-extrabold">$0</p>
          <ul className="mt-4 space-y-1.5 text-sm text-muted">
            <li>{PLANS.free.monthlyLimit.toLocaleString()} emails a month</li>
            <li>CSV and Excel import, merge tags, drag-and-drop designer</li>
            <li>Shared attachments, unsubscribe handling, suppressions</li>
          </ul>
          <ButtonLink href="/register" variant="secondary" className="mt-6 w-full">Create free account</ButtonLink>
        </Card>
        <Card className="border-brand-500 p-6">
          <h2 className="font-wide text-xl font-bold">Pro</h2>
          <p className="font-wide mt-1 text-3xl font-extrabold">
            ${PLANS.pro.priceMonthlyUsd}<span className="text-base font-semibold text-muted"> / month</span>
          </p>
          <ul className="mt-4 space-y-1.5 text-sm text-muted">
            <li>{PLANS.pro.monthlyLimit.toLocaleString()} emails a month</li>
            <li>A different attachment for each recipient (certificates, invoices, tickets)</li>
            <li>Sender address rotation to keep spam rates down</li>
          </ul>
          {lifetime && (
            <p className="mt-4 rounded-lg bg-sunken p-3 text-sm">
              <span className="font-semibold">Lifetime deal: ${PLANS.pro.priceLifetimeUsd} once.</span>{" "}
              <span className="text-muted">Pro forever. {left} left at this price.</span>
            </p>
          )}
          <ButtonLink href="/register" className="mt-6 w-full">Start free, upgrade anytime</ButtonLink>
        </Card>
      </div>
    </>
  );
}
