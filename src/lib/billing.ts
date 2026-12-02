import "server-only";
import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { PLANS, lifetimeDealEnabled, lifetimeDealLimit } from "./plans";

export async function lifetimeSold() {
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)` })
    .from(schema.payments)
    .where(and(eq(schema.payments.kind, "lifetime"), isNull(schema.payments.refundedAt)));
  return Number(n);
}

export async function lifetimeDealAvailable() {
  return lifetimeDealEnabled() && (await lifetimeSold()) < lifetimeDealLimit();
}

const toDate = (v: unknown) => (typeof v === "string" && v ? new Date(v) : null);

/** A PayPal subscription object (from the API or a webhook) became active. */
export async function applySubscription(sub: { id: string; status: string; custom_id?: string; billing_info?: { next_billing_time?: string } }) {
  const userId = sub.custom_id;
  if (!userId) return;
  const [user] = await db
    .select({ id: schema.users.id, planSource: schema.users.planSource, planExpiresAt: schema.users.planExpiresAt })
    .from(schema.users)
    .where(eq(schema.users.id, userId));
  if (!user) return;
  const nextBillingAt = toDate(sub.billing_info?.next_billing_time);
  await db
    .insert(schema.subscriptions)
    .values({ userId, paypalSubscriptionId: sub.id, status: sub.status, nextBillingAt })
    .onDuplicateKeyUpdate({ set: { status: sub.status, ...(nextBillingAt ? { nextBillingAt } : {}) } });
  // Lifetime and permanent admin grants are never overridden. A time-limited or expired admin grant
  // (e.g. the launch grace period) gives way to a real paid subscription.
  if (user.planSource === "lifetime" || (user.planSource === "admin" && user.planExpiresAt === null)) return;
  await db.update(schema.users).set({ plan: "pro", planSource: "subscription", planExpiresAt: null }).where(eq(schema.users.id, userId));
}

/** The subscription was cancelled: keep Pro until the period the user already paid for ends. */
export async function applyCancellation(sub: { id: string; custom_id?: string; billing_info?: { next_billing_time?: string } }) {
  const [row] = await db.select().from(schema.subscriptions).where(eq(schema.subscriptions.paypalSubscriptionId, sub.id));
  const userId = row?.userId ?? sub.custom_id;
  if (!userId) return;
  const expires = toDate(sub.billing_info?.next_billing_time) ?? row?.nextBillingAt ?? new Date();
  await db.update(schema.subscriptions).set({ status: "CANCELLED" }).where(eq(schema.subscriptions.paypalSubscriptionId, sub.id));
  await db
    .update(schema.users)
    .set({ planExpiresAt: expires })
    .where(and(eq(schema.users.id, userId), eq(schema.users.planSource, "subscription")));
}

/** The subscription is gone (suspended for failed payment, or expired): drop to Free now. */
export async function applyEnded(sub: { id: string; status: string }) {
  const [row] = await db.select().from(schema.subscriptions).where(eq(schema.subscriptions.paypalSubscriptionId, sub.id));
  if (!row) return;
  await db.update(schema.subscriptions).set({ status: sub.status }).where(eq(schema.subscriptions.id, row.id));
  await db
    .update(schema.users)
    .set({ plan: "free", planSource: null, planExpiresAt: null })
    .where(and(eq(schema.users.id, row.userId), eq(schema.users.planSource, "subscription")));
}

export async function recordSubscriptionPayment(p: { saleId: string; subscriptionId: string; amount: string; currency: string; nextBillingAt: Date }) {
  const [row] = await db.select().from(schema.subscriptions).where(eq(schema.subscriptions.paypalSubscriptionId, p.subscriptionId));
  // The payment can arrive before the ACTIVATED event: fail so PayPal retries once the subscription exists.
  if (!row) throw new Error(`Subscription ${p.subscriptionId} not recorded yet`);
  await db
    .insert(schema.payments)
    .ignore()
    .values({
      userId: row.userId,
      kind: "subscription",
      paypalSubscriptionId: p.subscriptionId,
      paypalPaymentId: p.saleId,
      amount: p.amount,
      currency: p.currency,
    });
  await db.update(schema.subscriptions).set({ nextBillingAt: p.nextBillingAt }).where(eq(schema.subscriptions.id, row.id));
}

/** A lifetime order was captured: record the payment and unlock Pro for good. */
export async function recordLifetime(p: { userId: string; orderId: string; captureId: string; amount: string; currency: string }) {
  const [user] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.id, p.userId));
  if (!user) return false;
  await db
    .insert(schema.payments)
    .ignore()
    .values({ userId: p.userId, kind: "lifetime", paypalOrderId: p.orderId, paypalPaymentId: p.captureId, amount: p.amount, currency: p.currency });
  await db
    .update(schema.users)
    .set({ plan: "pro", planSource: "lifetime", planExpiresAt: null })
    .where(eq(schema.users.id, p.userId));
  return true;
}

/** A lifetime payment was refunded: revoke Pro unless the user still holds another paid lifetime purchase. */
export async function recordLifetimeRefund(captureId: string) {
  const [pay] = await db.select().from(schema.payments).where(eq(schema.payments.paypalPaymentId, captureId));
  if (!pay || pay.kind !== "lifetime") return;
  await db.update(schema.payments).set({ refundedAt: new Date() }).where(eq(schema.payments.id, pay.id));
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)` })
    .from(schema.payments)
    .where(and(eq(schema.payments.userId, pay.userId), eq(schema.payments.kind, "lifetime"), isNull(schema.payments.refundedAt), ne(schema.payments.id, pay.id)));
  if (Number(n) === 0) {
    await db
      .update(schema.users)
      .set({ plan: "free", planSource: null, planExpiresAt: null })
      .where(and(eq(schema.users.id, pay.userId), eq(schema.users.planSource, "lifetime")));
  }
}

export const proPrices = { monthly: PLANS.pro.priceMonthlyUsd, lifetime: PLANS.pro.priceLifetimeUsd };
