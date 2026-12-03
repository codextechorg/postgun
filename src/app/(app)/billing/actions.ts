"use server";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { applyCancellation, lifetimeDealAvailable } from "@/lib/billing";
import { finishOrder, finishSubscription } from "@/lib/checkout";
import { PLANS, billingEnabled } from "@/lib/plans";
import { cancelSubscription as paypalCancel, createOrder, createSubscription, getSubscription } from "@/lib/paypal";
import { siteUrl } from "@/lib/site";

const fail = (message: string): never => redirect(`/billing?error=${encodeURIComponent(message)}`);

type User = Awaited<ReturnType<typeof requireUser>>;
type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const UNREACHABLE = "Couldn't reach PayPal. Try again in a moment.";
const UNCONFIRMED = "We couldn't confirm that payment yet. If you were charged, your plan will update within a few minutes.";

async function guard() {
  const user = await requireUser();
  if (!billingEnabled()) redirect("/dashboard");
  return user;
}

// The checks every monthly checkout passes, whether it goes through the PayPal buttons or the redirect.
async function monthlyBlocker(user: User) {
  if (!process.env.PAYPAL_PLAN_PRO) return "Billing is not fully configured yet.";
  if (user.planSource === "lifetime") return "You already have lifetime Pro.";
  const [existing] = await db
    .select({ id: schema.subscriptions.id })
    .from(schema.subscriptions)
    .where(and(eq(schema.subscriptions.userId, user.id), eq(schema.subscriptions.status, "ACTIVE")));
  if (existing) return "You already have an active subscription.";
  return null;
}

async function lifetimeBlocker(user: User) {
  if (user.planSource === "lifetime") return "You already have lifetime Pro.";
  if (!(await lifetimeDealAvailable())) return "The lifetime deal is no longer available.";
  return null;
}

// Return URLs are always set: the buttons' "auto" mode can itself fall back to a full-page redirect
// (some mobile browsers), and the redirect checkout below needs them too. /billing/return confirms those.
const newSubscription = (user: User) =>
  createSubscription({
    planId: process.env.PAYPAL_PLAN_PRO!,
    userId: user.id,
    returnUrl: `${siteUrl()}/billing/return?kind=subscription`,
    cancelUrl: `${siteUrl()}/billing`,
  });

const newOrder = (user: User) =>
  createOrder({
    amountUsd: PLANS.pro.priceLifetimeUsd,
    userId: user.id,
    description: "Postgun Pro, lifetime",
    returnUrl: `${siteUrl()}/billing/return?kind=order`,
    cancelUrl: `${siteUrl()}/billing`,
  });

// --- PayPal buttons: the server creates the subscription or order, the buyer approves it in PayPal's popup,
// then the server confirms it with PayPal. The browser only ever passes ids around.

export async function startSubscription(): Promise<Result<{ id: string }>> {
  const user = await guard();
  const blocked = await monthlyBlocker(user);
  if (blocked) return { ok: false, error: blocked };
  try {
    return { ok: true, id: (await newSubscription(user)).id };
  } catch (err) {
    console.error(err);
    return { ok: false, error: UNREACHABLE };
  }
}

export async function confirmSubscription(subscriptionId: string): Promise<Result> {
  const user = await guard();
  if (typeof subscriptionId !== "string" || !subscriptionId) return { ok: false, error: UNCONFIRMED };
  try {
    if (await finishSubscription(user.id, subscriptionId)) return { ok: true };
  } catch (err) {
    console.error("subscription confirm failed", err);
  }
  return { ok: false, error: UNCONFIRMED };
}

export async function startLifetime(): Promise<Result<{ id: string }>> {
  const user = await guard();
  const blocked = await lifetimeBlocker(user);
  if (blocked) return { ok: false, error: blocked };
  try {
    return { ok: true, id: (await newOrder(user)).id };
  } catch (err) {
    console.error(err);
    return { ok: false, error: UNREACHABLE };
  }
}

export async function confirmLifetime(orderId: string): Promise<Result> {
  const user = await guard();
  if (typeof orderId !== "string" || !orderId) return { ok: false, error: UNCONFIRMED };
  try {
    if (await finishOrder(user.id, orderId)) return { ok: true };
  } catch (err) {
    console.error("lifetime confirm failed", err);
  }
  return { ok: false, error: UNCONFIRMED };
}

// --- Redirect checkout: the fallback when the PayPal buttons can't load (blocked script, no JavaScript).
// PayPal sends the buyer back to /billing/return, which confirms the same way.

export async function subscribeMonthly() {
  const user = await guard();
  const blocked = await monthlyBlocker(user);
  if (blocked) return fail(blocked);
  let url: string | undefined;
  try {
    url = (await newSubscription(user)).approveUrl;
  } catch (err) {
    console.error(err);
  }
  if (!url) return fail(UNREACHABLE);
  redirect(url);
}

export async function buyLifetime() {
  const user = await guard();
  const blocked = await lifetimeBlocker(user);
  if (blocked) return fail(blocked);
  let url: string | undefined;
  try {
    url = (await newOrder(user)).approveUrl;
  } catch (err) {
    console.error(err);
  }
  if (!url) return fail(UNREACHABLE);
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
