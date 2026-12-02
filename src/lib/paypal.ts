// Not "server-only": scripts/paypal-setup.ts imports it under tsx. Never import this from a client component.

// Minimal PayPal REST client (Subscriptions for monthly Pro, Orders v2 for the lifetime deal).
// Everything runs server-side: we create a payment, send the buyer to PayPal's approve link,
// then verify the result with PayPal on return and again through signed webhooks.

const base = () =>
  process.env.PAYPAL_ENV === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";

let cached: { token: string; expires: number } | null = null;

async function accessToken() {
  if (cached && cached.expires > Date.now() + 30_000) return cached.token;
  const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString("base64");
  const res = await fetch(`${base()}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) throw new Error(`PayPal auth failed (${res.status})`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: json.access_token, expires: Date.now() + json.expires_in * 1000 };
  return cached.token;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

async function api(path: string, init: { method?: string; body?: unknown } = {}): Promise<Json> {
  const res = await fetch(`${base()}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) throw new Error(`PayPal ${init.method ?? "GET"} ${path} failed (${res.status}): ${json.message ?? text.slice(0, 200)}`);
  return json;
}

const link = (json: Json, ...rels: string[]) =>
  (json.links as { rel: string; href: string }[] | undefined)?.find((l) => rels.includes(l.rel))?.href as string | undefined;

export async function createSubscription(opts: { planId: string; userId: string; returnUrl: string; cancelUrl: string }) {
  const sub = await api("/v1/billing/subscriptions", {
    method: "POST",
    body: {
      plan_id: opts.planId,
      custom_id: opts.userId,
      application_context: {
        brand_name: "Postgun",
        user_action: "SUBSCRIBE_NOW",
        shipping_preference: "NO_SHIPPING",
        return_url: opts.returnUrl,
        cancel_url: opts.cancelUrl,
      },
    },
  });
  const approve = link(sub, "approve");
  if (!approve) throw new Error("PayPal did not return an approval link");
  return approve;
}

export const getSubscription = (id: string) => api(`/v1/billing/subscriptions/${encodeURIComponent(id)}`);

export const cancelSubscription = (id: string, reason: string) =>
  api(`/v1/billing/subscriptions/${encodeURIComponent(id)}/cancel`, { method: "POST", body: { reason } });

export async function createOrder(opts: { amountUsd: number; userId: string; description: string; returnUrl: string; cancelUrl: string }) {
  const order = await api("/v2/checkout/orders", {
    method: "POST",
    body: {
      intent: "CAPTURE",
      purchase_units: [
        {
          custom_id: opts.userId,
          description: opts.description,
          amount: { currency_code: "USD", value: opts.amountUsd.toFixed(2) },
        },
      ],
      payment_source: {
        paypal: {
          experience_context: {
            brand_name: "Postgun",
            user_action: "PAY_NOW",
            shipping_preference: "NO_SHIPPING",
            return_url: opts.returnUrl,
            cancel_url: opts.cancelUrl,
          },
        },
      },
    },
  });
  const approve = link(order, "payer-action", "approve");
  if (!approve) throw new Error("PayPal did not return an approval link");
  return approve;
}

export const getOrder = (id: string) => api(`/v2/checkout/orders/${encodeURIComponent(id)}`);

export const captureOrder = (id: string) =>
  api(`/v2/checkout/orders/${encodeURIComponent(id)}/capture`, { method: "POST", body: {} });

export async function verifyWebhook(headers: Headers, event: unknown) {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) return false;
  const h = (n: string) => headers.get(n) ?? "";
  try {
    const res = await api("/v1/notifications/verify-webhook-signature", {
      method: "POST",
      body: {
        auth_algo: h("paypal-auth-algo"),
        cert_url: h("paypal-cert-url"),
        transmission_id: h("paypal-transmission-id"),
        transmission_sig: h("paypal-transmission-sig"),
        transmission_time: h("paypal-transmission-time"),
        webhook_id: webhookId,
        webhook_event: event,
      },
    });
    return res.verification_status === "SUCCESS";
  } catch {
    return false;
  }
}

// Used by scripts/paypal-setup.ts
export async function createProductAndMonthlyPlan(priceUsd: number) {
  const product = await api("/v1/catalogs/products", {
    method: "POST",
    body: { name: "Postgun Pro", description: "Postgun Pro plan", type: "SERVICE", category: "SOFTWARE" },
  });
  const plan = await api("/v1/billing/plans", {
    method: "POST",
    body: {
      product_id: product.id,
      name: "Postgun Pro (monthly)",
      status: "ACTIVE",
      billing_cycles: [
        {
          frequency: { interval_unit: "MONTH", interval_count: 1 },
          tenure_type: "REGULAR",
          sequence: 1,
          total_cycles: 0,
          pricing_scheme: { fixed_price: { value: priceUsd.toFixed(2), currency_code: "USD" } },
        },
      ],
      payment_preferences: { auto_bill_outstanding: true, payment_failure_threshold: 2 },
    },
  });
  return { productId: product.id as string, planId: plan.id as string };
}
