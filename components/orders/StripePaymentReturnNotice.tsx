"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LoaderCircle } from "lucide-react";

type PaymentStatus = "PENDING" | "AUTHORIZED" | "PAID" | "FAILED" | "REFUNDED";

export function StripePaymentReturnNotice({
  orderId,
  isPaid,
}: {
  orderId: string;
  isPaid: boolean;
}) {
  const router = useRouter();
  const [confirmed, setConfirmed] = useState(isPaid);
  const [checking, setChecking] = useState(!isPaid);

  useEffect(() => {
    if (isPaid) return;
    let cancelled = false;

    async function confirmPayment() {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        try {
          const response = await fetch("/api/payments/status", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId }),
            cache: "no-store",
          });
          const result = await response.json() as { paymentStatus?: PaymentStatus };
          if (cancelled) return;
          if (response.ok && result.paymentStatus === "PAID") {
            setConfirmed(true);
            setChecking(false);
            router.refresh();
            return;
          }
        } catch {
          if (cancelled) return;
        }

        if (attempt < 4) await new Promise((resolve) => setTimeout(resolve, 2000));
      }

      if (!cancelled) setChecking(false);
    }

    void confirmPayment();
    return () => {
      cancelled = true;
    };
  }, [isPaid, orderId, router]);

  return (
    <section
      className={`mb-6 flex items-start gap-3 border p-4 ${
        confirmed
          ? "border-[#bfdfcf] bg-[#edf7f1] text-[#16734e]"
          : "border-[#e8d9a8] bg-[#fff9e8] text-[#695518]"
      }`}
      role="status"
      aria-live="polite"
    >
      {confirmed ? <CheckCircle2 className="mt-0.5 shrink-0" size={18} /> : checking ? <LoaderCircle className="mt-0.5 shrink-0 animate-spin" size={18} /> : null}
      <div>
        <p className="text-sm font-semibold">
          {confirmed ? "Payment confirmed" : "Confirming your Stripe payment"}
        </p>
        <p className="mt-1 text-sm">
          {confirmed
            ? "Your order is paid and ready to view."
            : checking
              ? "Stripe has returned you to your order. This can take a few seconds; do not pay again."
              : "Your payment is still processing. Check My Orders shortly; do not pay again."}
        </p>
      </div>
    </section>
  );
}