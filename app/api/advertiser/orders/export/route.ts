import "server-only";

import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function csvCell(value: string | number | null | undefined) {
  let text = value == null ? "" : String(value);
  if (/^[\u0000-\u0020]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

function dueDate(createdAt: Date, deliveryDays: number) {
  const date = new Date(createdAt);
  date.setDate(date.getDate() + deliveryDays);
  return date;
}

export async function GET() {
  const user = await requireRole("ADVERTISER");
  const orders = await prisma.order.findMany({
    where: { advertiserId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      websiteNameSnapshot: true,
      agreedPrice: true,
      agreedCurrency: true,
      agreedDeliveryTimeDays: true,
      createdAt: true,
      status: true,
    },
  });

  const rows = [
    ["Order ID", "Website", "Due date", "Status", "Paid"],
    ...orders.map((order) => [
      `LL-${order.id.slice(-4).toUpperCase()}`,
      order.websiteNameSnapshot,
      dueDate(order.createdAt, order.agreedDeliveryTimeDays).toISOString().slice(0, 10),
      order.status,
      new Intl.NumberFormat("en", {
        style: "currency",
        currency: order.agreedCurrency,
      }).format(Number(order.agreedPrice)),
    ]),
  ];
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");

  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="linkledger-orders.csv"',
      "cache-control": "private, no-store",
    },
  });
}
