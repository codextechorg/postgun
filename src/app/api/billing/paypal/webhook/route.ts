import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import {
  applyCancellation,
  applyEnded,
  applySubscription,
  recordLifetime,
  recordLifetimeRefund,
  recordSubscriptionPayment,
} from "@/lib/billing";
import { PLANS, billingEnabled } from "@/lib/plans";
import { getSubscription, verifyWebhook } from "@/lib/paypal";

/* eslint-disable @typescript-eslint/no-explicit-any */
async function handle(type: string, r: any) {
  switch (type) {
    case "BILLING.SUBSCRIPTION.ACTIVATED":
    case "BILLING.SUBSCRIPTION.UPDATED":
    case "BILLING.SUBSCRIPTION.RE-ACTIVATED":
      // Ignore subscriptions on any plan other than ours (the PayPal account may sell other things).
      if (r.plan_id !== process.env.PAYPAL_PLAN_PRO) break;
      if (r.status === "ACTIVE" || type !== "BILLING.SUBSCRIPTION.UPDATED") await applySubscription(r);
      break;
    case "BILLING.SUBSCRIPTION.CANCELLED":
      await applyCancellation(r);
      break;
    case "BILLING.SUBSCRIPTION.SUSPENDED":
    case "BILLING.SUBSCRIPTION.EXPIRED":
      await applyEnded({ id: r.id, status: r.status ?? type.split(".").pop()! });
      break;
    case "PAYMENT.SALE.COMPLETED": {
      const subscriptionId = r.billing_agreement_id;
      if (!subscriptionId) break;
      // The real next billing date comes from PayPal; fall back to one month out.
      let next = new Date(Date.now() + 31 * 86_400_000);
      try {
        const sub = await getSubscription(subscriptionId);
        if (sub.billing_info?.next_billing_time) next = new Date(sub.billing_info.next_billing_time);
      } catch {}
      await recordSubscriptionPayment({
        saleId: r.id,
        subscriptionId,
        amount: String(r.amount?.total ?? "0"),
        currency: r.amount?.currency ?? "USD",
        nextBillingAt: next,
      });
      break;
    }
    case "PAYMENT.CAPTURE.COMPLETED": {
      // Backup for the return page: the buyer may close the tab right after paying.
      if (!r.custom_id) break;
      // Only the exact lifetime price counts, in case this PayPal account sells anything else.
      if (Number(r.amount?.value) !== PLANS.pro.priceLifetimeUsd || r.amount?.currency_code !== "USD") break;
      await recordLifetime({
        userId: r.custom_id,
        orderId: r.supplementary_data?.related_ids?.order_id ?? "",
        captureId: r.id,
        amount: String(r.amount?.value ?? "0"),
        currency: r.amount?.currency_code ?? "USD",
      });
      break;
    }
    case "PAYMENT.CAPTURE.REVERSED":
    case "PAYMENT.CAPTURE.REFUNDED": {
      const up = (r.links as { rel: string; href: string }[] | undefined)?.find((l) => l.rel === "up")?.href;
      // Prefer the capture id from the "up" link (refunds); a reversal may carry the capture itself.
      const captureId = up?.split("/captures/")[1] ?? (type === "PAYMENT.CAPTURE.REVERSED" ? (r.id as string | undefined) : undefined);
      if (captureId) await recordLifetimeRefund(captureId);
      else console.warn(`PayPal ${type}: no capture id found in event`);
      break;
    }
  }
}

export async function POST(req: Request) {
  if (!billingEnabled()) return new Response("Billing is not enabled", { status: 404 });
  const raw = await req.text();
  let event: any;
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  if (!(await verifyWebhook(req.headers, event))) return new Response("Invalid signature", { status: 400 });

  // Idempotency: PayPal retries, so process each event id once.
  const [res] = (await db.insert(schema.paypalEvents).ignore().values({ eventId: event.id, type: event.event_type })) as unknown as [
    { affectedRows: number },
  ];
  if (!res.affectedRows) return new Response("ok");
  try {
    await handle(event.event_type, event.resource ?? {});
  } catch (err) {
    // Let PayPal retry: forget the event so the retry is processed.
    await db.delete(schema.paypalEvents).where(eq(schema.paypalEvents.eventId, event.id));
    console.error("paypal webhook failed", event.event_type, err);
    return new Response("error", { status: 500 });
  }
  return new Response("ok");
}
