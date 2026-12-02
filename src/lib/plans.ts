// Plans and limits. No "server-only" here: the worker process imports this too.
//
// Billing is opt-in. With no PAYPAL_CLIENT_ID set (every self-hosted install by default)
// there are no limits and every feature is unlocked.
import type { User } from "@/db/schema";

export const billingEnabled = () => Boolean(process.env.PAYPAL_CLIENT_ID);

export type PlanId = "free" | "pro";
export type Feature = "recipientFiles" | "rotation";

export const PLANS = {
  free: {
    id: "free" as const,
    name: "Free",
    monthlyLimit: 2_000,
    features: { recipientFiles: false, rotation: false },
  },
  pro: {
    id: "pro" as const,
    name: "Pro",
    monthlyLimit: 50_000,
    features: { recipientFiles: true, rotation: true },
    priceMonthlyUsd: 12,
    priceLifetimeUsd: 99,
  },
};

export const FEATURE_LABELS: Record<Feature, string> = {
  recipientFiles: "Per-recipient attachments",
  rotation: "Sender address rotation",
};

export type PlanUser = Pick<User, "plan" | "planExpiresAt" | "customMonthlyLimit">;

export function effectivePlan(user: PlanUser): PlanId {
  if (user.plan === "pro" && user.planExpiresAt && user.planExpiresAt.getTime() < Date.now()) return "free";
  return user.plan;
}

/** Emails per calendar month. Infinity when billing is off (self-hosted). */
export function monthlyLimit(user: PlanUser): number {
  if (!billingEnabled()) return Infinity;
  return user.customMonthlyLimit ?? PLANS[effectivePlan(user)].monthlyLimit;
}

export function hasFeature(user: PlanUser, feature: Feature): boolean {
  if (!billingEnabled()) return true;
  return PLANS[effectivePlan(user)].features[feature];
}

export const lifetimeDealLimit = () => Number(process.env.LIFETIME_DEAL_LIMIT ?? 100);
export const lifetimeDealEnabled = () => process.env.LIFETIME_DEAL_ENABLED === "true";
