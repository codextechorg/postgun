"use server";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { applyCancellation, lifetimeDealAvailable } from "@/lib/billing";
import { PLANS, billingEnabled } from "@/lib/plans";
import { cancelSubscription as paypalCancel, createOrder, createSubscription, getSubscription } from "@/lib/paypal";
import { siteUrl } from "@/lib/site";

const fail = (message: string): never => redirect(`/billing?error=${encodeURIComponent(message)}`);

async function guard() {
  const user = await requireUser();
  if (!billingEnabled()) redirect("/dashboard");
  return user;
}

export async function subscribeMonthly() {
  const user = await guard();
  const planId = process.env.PAYPAL_PLAN_PRO;
  if (!planId) return fail("Billing is not fully configured yet.");
  if (user.planSource === "lifetime") return fail("You already have lifetime Pro.");
  const [existing] = await db
    .select({ id: schema.subscriptions.id })
    .from(schema.subscriptions)
    .where(and(eq(schema.subscriptions.userId, user.id), eq(schema.subscriptions.status, "ACTIVE")));
  if (existing) return fail("You already have an active subscription.");
  let url: string;
  try {
    url = await createSubscription({
      planId,
      userId: user.id,
      returnUrl: `${siteUrl()}/billing/return?kind=subscription`,
      cancelUrl: `${siteUrl()}/billing`,
    });
  } catch (err) {
    console.error(err);
    return fail("Couldn't reach PayPal. Try again in a moment.");
  }
  redirect(url);
}

export async function buyLifetime() {
  const user = await guard();
  if (user.planSource === "lifetime") return fail("You already have lifetime Pro.");
  if (!(await lifetimeDealAvailable())) return fail("The lifetime deal is no longer available.");
  let url: string;
  try {
    url = await createOrder({
      amountUsd: PLANS.pro.priceLifetimeUsd,
      userId: user.id,
      description: "Postgun Pro, lifetime",
      returnUrl: `${siteUrl()}/billing/return?kind=order`,
      cancelUrl: `${siteUrl()}/billing`,
    });
  } catch (err) {
    console.error(err);
    return fail("Couldn't reach PayPal. Try again in a moment.");
  }
  redirect(url);
}

export async function cancelMonthly() {
  const user = await guard();
  const [row] = await db
    .select()
    .from(schema.subscriptions)
    .where(and(eq(schema.subscriptions.userId, user.id), eq(schema.subscriptions.status, "ACTIVE")));
  if (!row) return fail("No active subscription found.");
  try {
    await paypalCancel(row.paypalSubscriptionId, "Cancelled by the customer");
    // Keep Pro until the period already paid for ends.
    const sub = await getSubscription(row.paypalSubscriptionId).catch(() => ({ id: row.paypalSubscriptionId }));
    await applyCancellation({ ...sub, id: row.paypalSubscriptionId, custom_id: user.id });
  } catch (err) {
    console.error(err);
    return fail("Couldn't cancel with PayPal. Try again, or cancel from your PayPal account.");
  }
  redirect("/billing?status=cancelled");
}
