import "server-only";

import { requireRole } from "@/lib/auth";
import { getCurrencyMinorUnitExponent } from "@/lib/money";
import { prisma } from "@/lib/prisma";

function csvCell(value: string | number | null | undefined) {
  let text = value == null ? "" : String(value);
  if (/^[\u0000-\u0020]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET() {
  const user = await requireRole("ADVERTISER");
  const orders = await prisma.order.findMany({
    where: {
      advertiserId: user.id,
      paymentStatus: { in: ["PAID", "REFUNDED"] },
      paymentAmount: { not: null },
    },
    orderBy: [{ paymentCapturedAt: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      serviceNameSnapshot: true,
      websiteNameSnapshot: true,
      paymentStatus: true,
      paymentAmount: true,
      paymentCurrency: true,
      agreedCurrency: true,
      paymentCapturedAt: true,
      paymentRefundedAt: true,
      createdAt: true,
      paymentAttempts: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { provider: true },
      },
    },
  });

  const rows = [
    ["Date", "Order", "Service", "Website", "Method", "Status", "Amount", "Currency"],
    ...orders.map((order) => {
      const currency = order.paymentCurrency ?? order.agreedCurrency;
      const exponent = getCurrencyMinorUnitExponent(currency);
      const date = order.paymentStatus === "REFUNDED"
        ? order.paymentRefundedAt ?? order.paymentCapturedAt ?? order.createdAt
        : order.paymentCapturedAt ?? order.createdAt;
      return [
        date.toISOString(),
        `LL-${order.id.slice(-4).toUpperCase()}`,
        order.serviceNameSnapshot,
        order.websiteNameSnapshot,
        order.paymentAttempts[0]?.provider ?? "Not recorded",
        order.paymentStatus,
        order.paymentAmount === null ? "" : (order.paymentAmount / 10 ** exponent).toFixed(exponent),
        currency,
      ];
    }),
  ];
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");

  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="linkledger-billing.csv"',
      "cache-control": "private, no-store",
    },
  });
}
