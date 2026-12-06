// Stripe.js, loaded from js.stripe.com as Stripe requires (PCI): card details
// are typed into Stripe's own iframe and never reach our app or backend
// (PAY-01). Only the few calls we use are typed here.
//
// Needs NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY (pk_test_...) in frontend/.env.local.

export type StripeElement = {
  mount: (el: HTMLElement) => void;
  destroy: () => void;
  on: (event: "ready" | "change", handler: (e: unknown) => void) => void;
};

export type StripeElements = {
  create: (type: "payment", options?: Record<string, unknown>) => StripeElement;
};

export type StripeInstance = {
  elements: (options: {
    clientSecret: string;
    appearance?: Record<string, unknown>;
  }) => StripeElements;
  confirmPayment: (options: {
    elements: StripeElements;
    confirmParams: { return_url: string };
    redirect: "if_required";
  }) => Promise<{
    error?: { message?: string; type?: string };
    paymentIntent?: { status: string };
  }>;
};

declare global {
  interface Window {
    Stripe?: (publishableKey: string) => StripeInstance;
  }
}

export const STRIPE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "";

let loading: Promise<StripeInstance> | null = null;

export function loadStripe(): Promise<StripeInstance> {
  if (!STRIPE_KEY) {
    return Promise.reject(
      new Error(
        "Payments are not set up: NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is missing.",
      ),
    );
  }
  loading ??= new Promise<StripeInstance>((resolve, reject) => {
    const done = () =>
      window.Stripe
        ? resolve(window.Stripe(STRIPE_KEY))
        : reject(new Error("Stripe could not be loaded."));
    if (window.Stripe) return done();
    const script = document.createElement("script");
    script.src = "https://js.stripe.com/v3/";
    script.async = true;
    script.onload = done;
    script.onerror = () => {
      loading = null;
      reject(new Error("Stripe could not be loaded. Check your connection."));
    };
    document.head.appendChild(script);
  });
  return loading;
}
