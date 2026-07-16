import type { RazorpayOrder, RazorpayPaymentResult } from "@/types/wallet";

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description?: string;
  prefill?: { name?: string; email?: string };
  theme?: { color?: string };
  handler: (response: RazorpayPaymentResult) => void;
  modal?: { ondismiss?: () => void };
}

interface RazorpayCheckout {
  open: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayCheckout;
  }
}

const CHECKOUT_SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

let scriptLoadPromise: Promise<void> | null = null;

/** Loads Razorpay's Checkout script once and reuses the same promise on repeat calls. */
function loadRazorpayScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Razorpay Checkout can only be opened in the browser"));
  }
  if (window.Razorpay) {
    return Promise.resolve();
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  scriptLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = CHECKOUT_SCRIPT_SRC;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error("Failed to load Razorpay Checkout"));
    };
    document.body.appendChild(script);
  });

  return scriptLoadPromise;
}

export interface OpenCheckoutInput {
  order: RazorpayOrder;
  name: string;
  description?: string;
  prefill?: { name?: string; email?: string };
}

/** Opens Razorpay Checkout for the given order, resolving with the payment result on success. */
export async function openRazorpayCheckout(
  input: OpenCheckoutInput
): Promise<RazorpayPaymentResult> {
  await loadRazorpayScript();

  if (!window.Razorpay) {
    throw new Error("Razorpay Checkout failed to load");
  }

  return new Promise((resolve, reject) => {
    const checkout = new window.Razorpay!({
      key: input.order.keyId,
      amount: input.order.amount,
      currency: input.order.currency,
      order_id: input.order.orderId,
      name: input.name,
      description: input.description,
      prefill: input.prefill,
      theme: { color: "#171717" },
      handler: (response) => resolve(response),
      modal: {
        ondismiss: () => reject(new Error("Payment cancelled")),
      },
    });
    checkout.open();
  });
}
