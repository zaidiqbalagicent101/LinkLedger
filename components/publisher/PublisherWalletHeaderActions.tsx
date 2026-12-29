"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CreditCard, X } from "lucide-react";
import { PublisherWithdrawalForm } from "@/components/publisher/PublisherWithdrawalForm";

export function PublisherWalletHeaderActions({
  canWithdraw,
  walletId,
  currency,
  availableBalance,
  minimumAmount,
  amountStep,
  idempotencyKey,
}: {
  canWithdraw: boolean;
  walletId?: string;
  currency?: string;
  availableBalance?: string;
  minimumAmount?: string;
  amountStep?: string;
  idempotencyKey?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <div className="flex items-center gap-2.5">
        {canWithdraw ? (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0e8062] px-4 text-[13px] font-bold text-white transition hover:bg-[#096a50]"
          >
            <CreditCard size={15} /> Withdraw
          </button>
        ) : (
          <a
            href="#stripe-connect"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0e8062] px-4 text-[13px] font-bold !text-white transition hover:bg-[#096a50]"
          >
            <CreditCard size={15} /> Set up withdrawals
          </a>
        )}
        <Link
          href="/publisher/requests"
          aria-label="Notifications and requests"
          title="Notifications and requests"
          className="grid size-11 place-items-center rounded-xl border border-[#d6e0da] bg-white text-[#1d382e] transition hover:bg-[#f4f8f5]"
        >
          <Bell size={17} />
        </Link>
      </div>

      {isOpen && walletId && currency && availableBalance && minimumAmount && amountStep && idempotencyKey && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09291f]/45 p-4" role="presentation">
          <button
            type="button"
            aria-label="Close withdrawal dialog"
            className="absolute inset-0 cursor-default"
            onClick={() => setIsOpen(false)}
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallet-withdraw-title"
            className="relative z-10 w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="wallet-withdraw-title" className="text-xl font-bold text-[#12211c]">Withdraw funds</h2>
                <p className="mt-1 text-sm text-[#718078]">Request a transfer to your connected bank account.</p>
              </div>
              <button
                type="button"
                aria-label="Close withdrawal dialog"
                onClick={() => setIsOpen(false)}
                className="grid size-9 shrink-0 place-items-center rounded-lg border border-[#dfe7e2] text-[#52645c] hover:bg-[#f5f8f6]"
              >
                <X size={17} />
              </button>
            </div>
            <PublisherWithdrawalForm
              walletId={walletId}
              currency={currency}
              availableBalance={availableBalance}
              minimumAmount={minimumAmount}
              amountStep={amountStep}
              idempotencyKey={idempotencyKey}
            />
          </section>
        </div>
      )}
    </>
  );
}