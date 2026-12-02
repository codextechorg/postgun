import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { applySubscription, recordLifetime } from "@/lib/billing";
import { PLANS, billingEnabled } from "@/lib/plans";
import { cancelSubscription, captureOrder, getOrder, getSubscription } from "@/lib/paypal";

export const metadata = { title: "Billing", robots: { index: false, follow: false } };

/* eslint-disable @typescript-eslint/no-explicit-any */
// PayPal sends the buyer here after approval. Nothing in the URL is trusted: we ask PayPal what happened
// and check it belongs to this user. Every step is idempotent, so a refresh does no harm.
async function finishSubscription(userId: string, subscriptionId: string) {
  const sub = await getSubscription(subscriptionId);
  if (sub.custom_id !== userId || sub.plan_id !== process.env.PAYPAL_PLAN_PRO) return false;
  if (!["ACTIVE", "APPROVED"].includes(sub.status)) return false;
  await applySubscription(sub);
  return true;
}

async function finishOrder(userId: string, orderId: string) {
  let order: any = await getOrder(orderId);
  const unit = order.purchase_units?.[0];
  if (unit?.custom_id !== userId) return false;
  if (order.status === "APPROVED") order = await captureOrder(orderId);
  const capture = order.purchase_units?.[0]?.payments?.captures?.[0];
  if (order.status !== "COMPLETED" || capture?.status !== "COMPLETED") return false;
  if (Number(capture.amount?.value) !== PLANS.pro.priceLifetimeUsd || capture.amount?.currency_code !== "USD") return false;
  await recordLifetime({
    userId,
    orderId,
    captureId: capture.id,
    amount: String(capture.amount.value),
    currency: capture.amount.currency_code,
  });
  // Lifetime replaces any monthly subscription.
  const subs = await db
    .select()
    .from(schema.subscriptions)
    .where(and(eq(schema.subscriptions.userId, userId), eq(schema.subscriptions.status, "ACTIVE")));
  for (const s of subs) {
    await cancelSubscription(s.paypalSubscriptionId, "Upgraded to lifetime").catch(() => {});
    await db.update(schema.subscriptions).set({ status: "CANCELLED" }).where(eq(schema.subscriptions.id, s.id));
  }
  return true;
}

export default async function BillingReturn({ searchParams }: PageProps<"/billing/return">) {
  const user = await requireUser();
  if (!billingEnabled()) notFound();
  const sp = await searchParams;
  let ok = false;
  try {
    if (sp.kind === "subscription" && typeof sp.subscription_id === "string") ok = await finishSubscription(user.id, sp.subscription_id);
    else if (sp.kind === "order" && typeof sp.token === "string") ok = await finishOrder(user.id, sp.token);
  } catch (err) {
    console.error("billing return failed", err);
  }
  redirect(ok ? "/billing?status=success" : `/billing?error=${encodeURIComponent("We couldn't confirm that payment yet. If you were charged, your plan will update within a few minutes.")}`);
}
