import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { applySubscription, recordLifetime } from "@/lib/billing";
import { PLANS } from "@/lib/plans";
import { cancelSubscription, captureOrder, getOrder, getSubscription } from "@/lib/paypal";

/* eslint-disable @typescript-eslint/no-explicit-any */
// Confirms a checkout after the buyer approves it, either from the PayPal buttons (onApprove) or from the
// redirect return page. Nothing the browser sends is trusted: we ask PayPal what happened and check it belongs
// to this user. Every step is idempotent, so a retry or a refresh does no harm.

export async function finishSubscription(userId: string, subscriptionId: string) {
  const sub = await getSubscription(subscriptionId);
  if (sub.custom_id !== userId || sub.plan_id !== process.env.PAYPAL_PLAN_PRO) return false;
  if (!["ACTIVE", "APPROVED"].includes(sub.status)) return false;
  await applySubscription(sub);
  return true;
}

export async function finishOrder(userId: string, orderId: string) {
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
