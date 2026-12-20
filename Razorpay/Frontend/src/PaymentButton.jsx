import { useState } from "react";
import axios from "axios";

const payments = axios.create({
  baseURL: "http://localhost:3000/api/payments/",
  timeout: 20000,
});

export default function PaymentButton({ product }) {
  const [state, setState] = useState("idle");
  const labels = {
    preparing: "Preparing…",
    checkout: "Checkout open",
    verifying: "Verifying…",
    paid: "Payment confirmed",
    uncertain: "Payment unconfirmed",
  };

  async function handlePayment() {
    setState("preparing");
    try {
      if (!window.Razorpay) {
        setState("unavailable");
        return;
      }
      const { data: order } = await payments.post("create-order");
      if (!order.id || !order.keyId) {
        setState("configuration");
        return;
      }
      if (Number(order.amount) !== product.price.amount ||
          order.currency !== (product.price.currency || "INR")) {
        setState("changed");
        return;
      }
      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "Dialtone",
        description: product.title,
        order_id: order.id,
        theme: { color: "#201e1b" },
        modal: {
          ondismiss: () => setState(current => current === "checkout" ? "idle" : current),
        },
        handler: async (response) => {
          setState("verifying");
          try {
            const { data } = await payments.post("verify", {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
            setState(data.status === "success" ? "paid" : "uncertain");
          } catch {
            setState("uncertain");
          }
        },
      });
      setState("checkout");
      checkout.open();
    } catch (error) {
      setState(error.response?.data?.code === "PAYMENT_AUTH_FAILED" ? "configuration" : "error");
    }
  }

  return <div className="payment" aria-live="polite">
    <button className="action" disabled={Boolean(labels[state])} onClick={handlePayment}>
      {labels[state] || "Pay now"}
      {["preparing", "verifying"].includes(state) && <span className="spinner" />}
      {!labels[state] && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18m-8-8 8 8-8 8"/></svg>}
    </button>
    {state === "configuration" && <p>Checkout is unavailable. The store needs to check its Razorpay API keys.</p>}
    {state === "unavailable" && <p>Razorpay didn’t load. Check your connection and reload the page.</p>}
    {state === "changed" && <p>The order price has changed. Reload to see the latest price.</p>}
    {state === "error" && <p>Checkout couldn’t open. Please try again later.</p>}
    {state === "uncertain" && <p>Check your payment status before trying again.</p>}
    <small><svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>
    </svg>Secured by Razorpay · Test mode</small>
  </div>;
}
