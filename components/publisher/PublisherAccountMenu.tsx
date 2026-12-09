import Link from "next/link";
import { Wallet } from "lucide-react";
import { PublisherAccountMenuClient } from "@/components/publisher/PublisherAccountMenuClient";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PublisherAccountMenu() {
  const publisher = await requireRole("PUBLISHER");
  const wallets = await prisma.publisherWallet.findMany({
    where: { publisherId: publisher.id },
    orderBy: { currency: "asc" },
    select: {
      currency: true,
      availableBalance: true,
      pendingBalance: true,
      onHoldBalance: true,
    },
  });
  const balances = wallets.map((wallet) => {
    const total = wallet.availableBalance
      .add(wallet.pendingBalance)
      .add(wallet.onHoldBalance);
    const amount = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: wallet.currency,
      currencyDisplay: "code",
    }).format(total.toNumber());

    return { currency: wallet.currency, amount };
  });
  const summaryLabel = balances.length
    ? balances.map(({ amount }) => amount).join(" · ")
    : "No balance yet";

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <Link
        href="/publisher/wallet"
        aria-label={`Wallet total, including pending and on-hold balances: ${summaryLabel}`}
        title={`Wallet total, including pending and on-hold balances: ${summaryLabel}`}
        className="inline-flex min-h-10 max-w-[190px] items-center gap-2 rounded-[4px] border border-[#dce5df] bg-white px-2.5 text-[#315d48] transition-colors hover:border-[#9bb9a7] hover:bg-[#f7faf8] sm:max-w-[250px] sm:px-3"
      >
        <Wallet size={16} aria-hidden="true" className="shrink-0" />
        <span className="truncate text-[10px] font-semibold tabular-nums sm:text-[11px]">
          {balances[0]?.amount ?? "No balance yet"}
        </span>
        {balances.length > 1 && (
          <span className="shrink-0 text-[9px] font-semibold text-[#78857e]">
            +{balances.length - 1}
          </span>
        )}
      </Link>
      <PublisherAccountMenuClient />
    </div>
  );
}