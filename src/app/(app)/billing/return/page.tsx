import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { finishOrder, finishSubscription } from "@/lib/checkout";
import { billingEnabled } from "@/lib/plans";

export const metadata = { title: "Billing", robots: { index: false, follow: false } };

// PayPal sends the buyer here after approving a redirect checkout (the fallback used when the PayPal buttons
// can't load). The buttons confirm in place through the billing actions instead.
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
