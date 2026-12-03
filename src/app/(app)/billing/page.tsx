import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { lifetimeDealAvailable, lifetimeSold } from "@/lib/billing";
import { PLANS, billingEnabled, effectivePlan, lifetimeDealLimit, monthlyLimit } from "@/lib/plans";
import { getUsed, nextPeriodStart } from "@/lib/usage";
import { Badge, Card, Notice, PageHeader, SectionTitle } from "@/components/ui";
import { ConfirmButton } from "@/components/confirm-button";
import { SubmitButton } from "@/components/submit-button";
import { UsageMeter } from "@/components/usage-meter";
import { buyLifetime, cancelMonthly, subscribeMonthly } from "./actions";
import { PayPalButtons } from "./paypal-buttons";

export const metadata = { title: "Billing" };

const fmt = (d: Date) => d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });

export default async function BillingPage({ searchParams }: PageProps<"/billing">) {
  const user = await requireUser();
  if (!billingEnabled()) notFound();
  const sp = await searchParams;
  const plan = effectivePlan(user);
  const limit = monthlyLimit(user);
  const [used, lifetimeOpen, sold, [activeSub]] = await Promise.all([
    getUsed(user.id),
    lifetimeDealAvailable(),
    lifetimeSold(),
    db
      .select()
      .from(schema.subscriptions)
      .where(and(eq(schema.subscriptions.userId, user.id), eq(schema.subscriptions.status, "ACTIVE"))),
  ]);
  const left = lifetimeDealLimit() - sold;
  const isLifetime = user.planSource === "lifetime" && plan === "pro";
  const cancelling = plan === "pro" && user.planSource === "subscription" && user.planExpiresAt;
  // Time-limited admin grants (launch grace period) can be converted into a real purchase at any time.
  const canBuy = plan === "free" || Boolean(cancelling) || (user.planSource === "admin" && Boolean(user.planExpiresAt));
  // The client ID is public by design (PayPal loads it in the browser); the secret never leaves the server.
  const paypal = { clientId: process.env.PAYPAL_CLIENT_ID!, env: process.env.PAYPAL_ENV === "live" ? ("live" as const) : ("sandbox" as const) };
  // Redirect checkout forms, shown only when the PayPal buttons can't load.
  const monthlyFallback = (
    <form action={subscribeMonthly}>
      <SubmitButton className="w-full text-center whitespace-normal!" pendingText="Redirecting to PayPal…">
        Subscribe with PayPal
      </SubmitButton>
    </form>
  );
  const lifetimeFallback = (variant?: "secondary") => (
    <form action={buyLifetime}>
      <SubmitButton variant={variant} className="w-full text-center whitespace-normal!" pendingText="Redirecting to PayPal…">
        Buy lifetime
      </SubmitButton>
    </form>
  );

  return (
    <>
      <PageHeader title="Billing" description="Your plan and usage. Pro raises the monthly limit and adds per-recipient attachments and sender address rotation." />

      <div className="mb-8 space-y-3">
        {sp.status === "success" && <Notice tone="success">You&apos;re on Pro. Thank you!</Notice>}
        {sp.status === "cancelled" && <Notice tone="info">Your subscription is cancelled. Pro stays active until the end of the period you paid for.</Notice>}
        {typeof sp.error === "string" && <Notice>{sp.error}</Notice>}
      </div>

      <Card className="mb-10 p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <h2 className="font-wide text-lg font-bold">Your plan</h2>
          <Badge tone={plan === "pro" ? "completed" : "draft"}>{PLANS[plan].name}</Badge>
          {isLifetime && <span className="text-sm text-muted">Lifetime, never expires</span>}
          {user.planSource === "admin" && user.planExpiresAt && plan === "pro" && (
            <span className="text-sm text-muted">Included until {fmt(user.planExpiresAt)}</span>
          )}
          {cancelling && user.planExpiresAt && <span className="text-sm text-muted">Ends {fmt(user.planExpiresAt)}</span>}
        </div>
        <UsageMeter used={used} limit={limit} resets={fmt(nextPeriodStart())} />
        {activeSub && !cancelling && (
          <form action={cancelMonthly} className="mt-5">
            <ConfirmButton variant="danger" message="Cancel your Pro subscription? You keep Pro until the end of the period you've paid for.">
              Cancel subscription
            </ConfirmButton>
          </form>
        )}
      </Card>

      <SectionTitle>Plans</SectionTitle>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-4 sm:p-6">
          <h3 className="font-wide text-xl font-bold">Free</h3>
          <p className="mt-1 font-wide text-3xl font-extrabold">$0</p>
          <ul className="mt-4 space-y-1.5 text-sm text-muted">
            <li>{PLANS.free.monthlyLimit.toLocaleString()} emails a month</li>
            <li>CSV and Excel import, merge tags, designer</li>
            <li>Shared attachments</li>
          </ul>
        </Card>
        <Card className="border-brand-500 p-4 sm:p-6">
          <h3 className="font-wide text-xl font-bold">Pro</h3>
          <p className="mt-1 font-wide text-3xl font-extrabold">
            ${PLANS.pro.priceMonthlyUsd}
            <span className="text-base font-semibold text-muted"> / month</span>
          </p>
          <ul className="mt-4 space-y-1.5 text-sm text-muted">
            <li>{PLANS.pro.monthlyLimit.toLocaleString()} emails a month</li>
            <li>A different attachment for each recipient</li>
            <li>Sender address rotation</li>
          </ul>
          {canBuy ? (
            <div className="mt-6 space-y-3">
              {!isLifetime && <PayPalButtons {...paypal} kind="subscription" fallback={monthlyFallback} />}
              {lifetimeOpen && (
                <div className="rounded-lg border border-rule bg-sunken p-4">
                  <p className="text-sm font-semibold">Lifetime deal: ${PLANS.pro.priceLifetimeUsd} once</p>
                  <p className="mb-3 text-xs text-muted">Pro forever, same monthly limit. Only {left} left at this price.</p>
                  <PayPalButtons {...paypal} kind="order" fallback={lifetimeFallback("secondary")} />
                </div>
              )}
            </div>
          ) : (
            <p className="mt-6 text-sm font-semibold text-ok-700">This is your plan.</p>
          )}
        </Card>
      </div>
      {plan === "pro" && !isLifetime && lifetimeOpen && !cancelling && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rule bg-surface p-5">
          <p className="text-sm">
            <span className="font-semibold">Switch to the lifetime deal, ${PLANS.pro.priceLifetimeUsd} once.</span>{" "}
            <span className="text-muted">Your monthly subscription is cancelled automatically.</span>
          </p>
          <div className="w-full sm:w-64">
            <PayPalButtons {...paypal} kind="order" fallback={lifetimeFallback("secondary")} />
          </div>
        </div>
      )}
      <p className="mt-6 text-xs text-muted">Payments are processed by PayPal. See the refund policy and terms in the site footer.</p>
    </>
  );
}
