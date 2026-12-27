import "server-only";

import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function csvCell(value: string | number | null | undefined) {
  const text = value == null ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET(request: Request) {
  await requireRole("ADMIN");
  const url = new URL(request.url);
  const tab = url.searchParams.get("tab");
  const status = url.searchParams.get("status")?.toUpperCase();
  const provider = url.searchParams.get("provider")?.toUpperCase();
  const query = url.searchParams.get("q")?.trim();
  const month = url.searchParams.get("month")?.trim();

  const monthStart = month && /^\d{4}-\d{2}$/.test(month)
    ? new Date(`${month}-01T00:00:00.000Z`)
    : null;
  const monthEnd = monthStart
    ? new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 1))
    : null;

  const orders = await prisma.order.findMany({
    where: {
      OR: [{ razorpayOrderId: { not: null } }, { paymentAttempts: { some: {} } }],
      ...(tab === "held" ? { paymentStatus: "PAID", paymentRefundedAt: null } : {}),
      ...(["PENDING", "AUTHORIZED", "PAID", "FAILED", "REFUNDED"].includes(status ?? "")
        ? { paymentStatus: status as "PENDING" | "AUTHORIZED" | "PAID" | "FAILED" | "REFUNDED" }
        : {}),
      ...(["STRIPE", "RAZORPAY"].includes(provider ?? "")
        ? { paymentAttempts: { some: { provider: provider as "STRIPE" | "RAZORPAY" } } }
        : {}),
      ...(monthStart && monthEnd ? { createdAt: { gte: monthStart, lt: monthEnd } } : {}),
      ...(query
        ? {
            OR: [
              { id: { contains: query } },
              { websiteNameSnapshot: { contains: query } },
              { advertiser: { is: { OR: [{ fullName: { contains: query } }, { email: { contains: query } }] } } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 1000,
    select: {
      id: true,
      createdAt: true,
      websiteNameSnapshot: true,
      paymentStatus: true,
      paymentAmount: true,
      paymentCurrency: true,
      advertiser: { select: { fullName: true, email: true } },
      paymentAttempts: { orderBy: { createdAt: "desc" }, take: 1, select: { provider: true } },
    },
  });

  const rows = [
    ["Order", "Advertiser", "Email", "Website", "Provider", "Payment status", "Amount", "Currency", "Created"],
    ...orders.map((order) => {
      const provider = order.paymentAttempts[0]?.provider ?? "RAZORPAY";
      return [
        `LL-${order.id.slice(-4).toUpperCase()}`,
        order.advertiser.fullName,
        order.advertiser.email,
        order.websiteNameSnapshot,
        provider,
        order.paymentStatus,
        order.paymentAmount == null ? "" : (order.paymentAmount / 100).toFixed(2),
        order.paymentCurrency ?? "",
        order.createdAt.toISOString(),
      ];
    }),
  ];

  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");

  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="payments.csv"',
    },
  });
}
