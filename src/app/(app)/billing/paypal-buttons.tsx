"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Notice } from "@/components/ui";
import { Spinner } from "@/components/submit-button";
import { confirmLifetime, confirmSubscription, startLifetime, startSubscription } from "./actions";

// PayPal checkout buttons (PayPal Web SDK v6). The server creates the subscription or order and confirms it
// after approval (see actions.ts); the button only opens PayPal's checkout and passes ids back.
// If the SDK can't load (an ad blocker, a network policy) or PayPal isn't available for this buyer,
// the redirect form passed as `fallback` is shown instead.

type Kind = "subscription" | "order";
type Env = "sandbox" | "live";
type Created = { ok: true; id: string } | { ok: false; error: string };
type Confirmed = { ok: true } | { ok: false; error: string };

type Session = { start(options: { presentationMode: "auto" }, created: Promise<unknown>): Promise<void> };
type SessionCallbacks = {
  onApprove(data: { orderId?: string; subscriptionId?: string }): Promise<void>;
  onCancel(): void;
  onError(error: unknown): void;
};
type SdkInstance = {
  findEligibleMethods(options: { currencyCode: string; paymentFlow?: string }): Promise<{ isEligible(method: string): boolean }>;
  createPayPalOneTimePaymentSession(callbacks: SessionCallbacks): Session;
  createPayPalSubscriptionPaymentSession(callbacks: SessionCallbacks): Session;
};
type PayPalGlobal = { createInstance(options: { clientId: string; components: string[]; pageType: string }): Promise<SdkInstance> };

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "paypal-button": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & { type?: string };
    }
  }
}

// One SDK script and one instance for the page, shared by the monthly and lifetime buttons.
let instance: Promise<SdkInstance> | null = null;

function loadInstance(clientId: string, env: Env): Promise<SdkInstance> {
  instance ??= new Promise<PayPalGlobal>((resolve, reject) => {
    const existing = (window as unknown as { paypal?: PayPalGlobal }).paypal;
    if (existing?.createInstance) return resolve(existing);
    const script = document.createElement("script");
    script.src = env === "live" ? "https://www.paypal.com/web-sdk/v6/core" : "https://www.sandbox.paypal.com/web-sdk/v6/core";
    script.async = true;
    script.onload = () => {
      const paypal = (window as unknown as { paypal?: PayPalGlobal }).paypal;
      if (paypal?.createInstance) resolve(paypal);
      else reject(new Error("PayPal SDK loaded without createInstance"));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error("PayPal SDK failed to load"));
    };
    document.head.appendChild(script);
  })
    .then((paypal) => paypal.createInstance({ clientId, components: ["paypal-payments", "paypal-subscriptions"], pageType: "checkout" }))
    .catch((err) => {
      instance = null; // let a later mount try again
      throw err;
    });
  return instance;
}

const GENERIC = "PayPal couldn't complete that payment. Try again in a moment.";

export function PayPalButtons({ clientId, env, kind, fallback }: { clientId: string; env: Env; kind: Kind; fallback: ReactNode }) {
  const router = useRouter();
  const session = useRef<Session | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let gone = false;
    const confirm = async (result: Promise<Confirmed>) => {
      setBusy(true);
      const r = await result.catch((): Confirmed => ({ ok: false, error: GENERIC }));
      if (gone) return;
      if (r.ok) {
        router.push("/billing?status=success");
        router.refresh();
      } else {
        setBusy(false);
        setError(r.error);
      }
    };
    const callbacks: SessionCallbacks = {
      onApprove: (data) =>
        confirm(kind === "subscription" ? confirmSubscription(data.subscriptionId ?? "") : confirmLifetime(data.orderId ?? "")),
      onCancel: () => setBusy(false),
      onError: (err) => {
        console.error("PayPal checkout error", err);
        if (!gone) {
          setBusy(false);
          setError((prev) => prev ?? GENERIC);
        }
      },
    };

    loadInstance(clientId, env)
      .then(async (sdk) => {
        const methods = await sdk.findEligibleMethods(
          kind === "subscription" ? { currencyCode: "USD", paymentFlow: "RECURRING_PAYMENT" } : { currencyCode: "USD" },
        );
        if (gone) return;
        if (!methods.isEligible("paypal")) return setState("failed");
        session.current =
          kind === "subscription" ? sdk.createPayPalSubscriptionPaymentSession(callbacks) : sdk.createPayPalOneTimePaymentSession(callbacks);
        setState("ready");
      })
      .catch((err) => {
        console.error(err);
        if (!gone) setState("failed");
      });

    return () => {
      gone = true;
      session.current = null;
    };
  }, [clientId, env, kind, router]);

  async function onClick() {
    const s = session.current;
    if (!s || busy) return;
    setError(null);
    // The server action starts now but isn't awaited before start(): PayPal needs start() to run inside the
    // click so the browser allows its popup.
    const created = (kind === "subscription" ? startSubscription() : startLifetime()).then((r: Created) => {
      if (!r.ok) {
        setError(r.error);
        throw new Error(r.error);
      }
      return kind === "subscription" ? { subscriptionId: r.id } : { orderId: r.id };
    });
    try {
      await s.start({ presentationMode: "auto" }, created);
    } catch (err) {
      console.error(err);
      setError((prev) => prev ?? GENERIC);
    }
  }

  if (state === "failed") return <>{fallback}</>;

  return (
    <div className="space-y-3">
      {error && <Notice>{error}</Notice>}
      {state === "loading" && (
        <p className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-rule text-sm text-muted">
          <Spinner /> Loading PayPal…
        </p>
      )}
      {busy && (
        <p role="status" className="flex min-h-11 items-center justify-center gap-2 text-sm text-muted">
          <Spinner /> Confirming your payment…
        </p>
      )}
      <paypal-button
        type={kind === "subscription" ? "subscribe" : "pay"}
        className="paypal-gold block w-full"
        hidden={state !== "ready" || busy}
        onClick={onClick}
      />
    </div>
  );
}
