import { apiFetch } from "./api-client";

declare global {
  interface Window {
    Razorpay?: any;
  }
}

export function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Razorpay) return resolve(true);

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export interface RazorpayCheckoutOptions {
  amount: number;
  studentName: string;
  email?: string;
  mobile?: string;
  description?: string;
  receipt?: string;
  onSuccess: (result: { orderId: string; paymentId: string }) => void;
  onError: (message: string) => void;
}

export async function openRazorpayCheckout(opts: RazorpayCheckoutOptions) {
  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    opts.onError("Failed to load Razorpay Checkout SDK");
    return;
  }

  try {
    const orderRes = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/payments/razorpay/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: opts.amount,
        receipt: opts.receipt,
        notes: {
          studentName: opts.studentName,
          mobile: opts.mobile || "",
        },
      }),
    });

    const orderJson = await orderRes.json().catch(() => null);
    if (!orderRes.ok || !orderJson?.data?.orderId) {
      opts.onError(orderJson?.message || "Could not initialize Razorpay order");
      return;
    }

    const { orderId, amount, currency, keyId } = orderJson.data;

    const rzp = new window.Razorpay({
      key: keyId,
      amount,
      currency,
      name: "V-TECH Education CRM",
      description: opts.description || `Fee Payment - ${opts.studentName}`,
      order_id: orderId,
      prefill: {
        name: opts.studentName,
        email: opts.email || "",
        contact: opts.mobile || "",
      },
      theme: {
        color: "#635BDB",
      },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          const verifyRes = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/payments/razorpay/verify`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(response),
          });
          const verifyJson = await verifyRes.json().catch(() => null);
          if (!verifyRes.ok || !verifyJson?.data?.verified) {
            opts.onError(verifyJson?.message || "Payment signature verification failed");
            return;
          }
          opts.onSuccess({
            orderId: response.razorpay_order_id,
            paymentId: response.razorpay_payment_id,
          });
        } catch (err: any) {
          opts.onError(err?.message || "Payment verification failed");
        }
      },
    });

    rzp.on("payment.failed", (resp: any) => {
      opts.onError(resp?.error?.description || "Payment failed");
    });

    rzp.open();
  } catch (err: any) {
    opts.onError(err?.message || "Failed to start Razorpay payment");
  }
}
