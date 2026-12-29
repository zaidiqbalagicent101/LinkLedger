import { Suspense } from "react";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { getCollaborationResponseWindowStart } from "@/lib/collaboration-request-policy";

export default function PublisherDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ searchConsole?: string }>;
}) {
  return (
    <Suspense fallback={<div className="dashboard" />}>
      <PublisherDashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function PublisherDashboard({
  searchParams,
}: {
  searchParams: Promise<{ searchConsole?: string }>;
}) {
  const user = await requireRole("PUBLISHER");
  const currentMonth = new Date();
  const firstReportMonth = new Date(
    Date.UTC(currentMonth.getUTCFullYear(), currentMonth.getUTCMonth() - 5, 1),
  );
  const nextMonth = new Date(
    Date.UTC(currentMonth.getUTCFullYear(), currentMonth.getUTCMonth() + 1, 1),
  );
  const reportMonths = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      Date.UTC(
        firstReportMonth.getUTCFullYear(),
        firstReportMonth.getUTCMonth() + index,
        1,
      ),
    );

    return {
      key: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
      label: new Intl.DateTimeFormat("en-US", {
        month: "short",
        year: "2-digit",
        timeZone: "UTC",
      }).format(date),
    };
  });
  const orderOwnershipWhere = {
    website: {
      publisherProfile: {
        userId: user.id,
      },
    },
  };

  const [integration, profile, websiteCount, serviceCount, params, totalOrders, recentOrders, recentPaidOrders, ordersWithMessages, pendingRequests, publisherWallets, dashboardOrders, listedServices] = await Promise.all([
    prisma.publisherProfile.findUnique({
      where: { userId: user.id },
      select: {
        publisherName: true,
        businessName: true,
        country: true,
        contactNumber: true,
        description: true,
        profileImage: true,
        googleSearchConsoleIntegration: { select: { lastSyncedAt: true } },
        bingWebmasterIntegration: { select: { lastSyncedAt: true } },
      },
    }),
    prisma.publisherProfile.findUnique({
      where: { userId: user.id },
      select: {
        publisherName: true,
        businessName: true,
        country: true,
        contactNumber: true,
        description: true,
        profileImage: true,
      },
    }),
    prisma.publisherWebsite.count({ where: { publisherProfile: { userId: user.id } } }),
    prisma.publisherService.count({ where: { website: { publisherProfile: { userId: user.id } } } }),
    searchParams,
    prisma.order.count({ where: orderOwnershipWhere }),
    prisma.order.findMany({
      where: {
        ...orderOwnershipWhere,
        createdAt: { gte: firstReportMonth, lt: nextMonth },
      },
      select: { createdAt: true },
    }),
    prisma.order.findMany({
      where: {
        ...orderOwnershipWhere,
        paymentStatus: "PAID",
        paymentCapturedAt: { gte: firstReportMonth, lt: nextMonth },
        paymentAmount: { not: null },
        paymentCurrency: { not: null },
      },
      select: {
        paymentCapturedAt: true,
        paymentAmount: true,
        paymentCurrency: true,
      },
    }),
    prisma.order.findMany({
      where: {
        ...orderOwnershipWhere,
        messages: { some: {} },
      },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        topic: true,
        serviceNameSnapshot: true,
        websiteNameSnapshot: true,
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            body: true,
            createdAt: true,
            sender: { select: { fullName: true, role: true } },
          },
        },
      },
    }),
    prisma.collaborationRequest.findMany({
      where: {
        status: "PENDING",
        createdAt: { gte: getCollaborationResponseWindowStart() },
        website: { publisherProfile: { userId: user.id } },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        websiteNameSnapshot: true,
        proposedBudget: true,
        proposedCurrency: true,
      },
    }),
    prisma.publisherWallet.findMany({
      where: { publisherId: user.id },
      orderBy: { currency: "asc" },
      select: {
        currency: true,
        availableBalance: true,
        pendingBalance: true,
        onHoldBalance: true,
      },
    }),
    prisma.order.findMany({
      where: orderOwnershipWhere,
      select: {
        status: true,
        createdAt: true,
        completedAt: true,
        agreedDeliveryTimeDays: true,
      },
    }),
    prisma.publisherService.findMany({
      where: {
        isActive: true,
        archivedAt: null,
        website: { publisherProfile: { userId: user.id } },
      },
      select: { deliveryTimeDays: true },
    }),
  ]);

  const publisherMessages = ordersWithMessages.flatMap((order) => {
    const latestMessage = order.messages[0];
    if (!latestMessage || latestMessage.sender.role !== "ADVERTISER") return [];
    return [{
      id: order.id,
      title: order.topic?.trim() || order.serviceNameSnapshot,
      websiteName: order.websiteNameSnapshot,
      senderName: latestMessage.sender.fullName,
      body: latestMessage.body,
      createdAt: latestMessage.createdAt.toISOString(),
    }];
  });
  const publisherRequests = pendingRequests.map((request) => ({
    id: request.id,
    websiteName: request.websiteNameSnapshot,
    proposedBudget: Number(request.proposedBudget),
    proposedCurrency: request.proposedCurrency,
  }));
  const activeOrders = dashboardOrders.filter((order) =>
    order.status !== "COMPLETED" && order.status !== "CANCELLED",
  );
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const nextWeek = new Date(today);
  nextWeek.setDate(nextWeek.getDate() + 7);
  const dueThisWeek = activeOrders.filter((order) => {
    const due = new Date(order.createdAt);
    due.setDate(due.getDate() + order.agreedDeliveryTimeDays);
    due.setHours(0, 0, 0, 0);
    return due >= today && due < nextWeek;
  }).length;
  const deliveredDays = dashboardOrders.flatMap((order) =>
    order.status === "COMPLETED" && order.completedAt
      ? [Math.max(0, (order.completedAt.getTime() - order.createdAt.getTime()) / 86_400_000)]
      : [],
  );
  const averageDeliveryDays = deliveredDays.length
    ? Math.round(deliveredDays.reduce((sum, days) => sum + days, 0) / deliveredDays.length * 10) / 10
    : null;
  const listedDeliveryDays = listedServices.length
    ? Math.round(listedServices.reduce((sum, service) => sum + service.deliveryTimeDays, 0) / listedServices.length * 10) / 10
    : null;
  const primaryWallet = publisherWallets[0];
  const publisherSummary = {
    currency: primaryWallet?.currency ?? "USD",
    availableToWithdraw: Number(primaryWallet?.availableBalance ?? 0),
    earnedNotReleased: Number(primaryWallet?.pendingBalance ?? 0) + Number(primaryWallet?.onHoldBalance ?? 0),
    activeOrders: activeOrders.length,
    dueThisWeek,
    averageDeliveryDays,
    listedDeliveryDays,
  };

  const monthlyOrderCounts = new Map(
    reportMonths.map(({ key }) => [key, 0]),
  );
  const monthlyEarnings = new Map<string, Map<string, number>>();
  for (const order of recentOrders) {
    const monthKey = `${order.createdAt.getUTCFullYear()}-${String(order.createdAt.getUTCMonth() + 1).padStart(2, "0")}`;
    monthlyOrderCounts.set(monthKey, (monthlyOrderCounts.get(monthKey) ?? 0) + 1);
  }
  for (const order of recentPaidOrders) {
    if (!order.paymentCapturedAt || !order.paymentCurrency || order.paymentAmount === null) {
      continue;
    }

    const monthKey = `${order.paymentCapturedAt.getUTCFullYear()}-${String(order.paymentCapturedAt.getUTCMonth() + 1).padStart(2, "0")}`;
    const currencyTotals = monthlyEarnings.get(monthKey) ?? new Map<string, number>();
    currencyTotals.set(
      order.paymentCurrency,
      (currencyTotals.get(order.paymentCurrency) ?? 0) + order.paymentAmount,
    );
    monthlyEarnings.set(monthKey, currencyTotals);
  }

  const monthlyData = reportMonths.map(({ key, label }) => ({
    month: label,
    orderCount: monthlyOrderCounts.get(key) ?? 0,
    earnings: Array.from(monthlyEarnings.get(key) ?? [], ([currency, amountMinor]) => ({
      currency,
      amountMinor,
    })),
  }));

  return (
    <DashboardView
      user={user}
      publisherOrdersReport={{
        totalOrders,
        monthlyData,
      }}
      publisherMessages={publisherMessages}
      publisherRequests={publisherRequests}
      publisherSummary={publisherSummary}
      googleSearchConsole={{
        connected: Boolean(integration?.googleSearchConsoleIntegration),
        lastSyncedAt: integration?.googleSearchConsoleIntegration?.lastSyncedAt?.toISOString() ?? null,
        status: params.searchConsole,
      }}
      bingWebmaster={{
        connected: Boolean(integration?.bingWebmasterIntegration),
        lastSyncedAt: integration?.bingWebmasterIntegration?.lastSyncedAt?.toISOString() ?? null,
      }}
      profile={{
        publisherName: profile?.publisherName ?? "",
        businessName: profile?.businessName ?? null,
        country: profile?.country ?? "",
        contactNumber: profile?.contactNumber ?? null,
        description: profile?.description ?? "",
        profileImage: profile?.profileImage ?? null,
      }}
      websiteCount={websiteCount}
      serviceCount={serviceCount}
      publisherSetup={{
        hasWebsites: websiteCount > 0,
        profileComplete: Boolean(profile?.publisherName?.trim() && profile.country?.trim() && profile.description?.trim()),
        hasServices: serviceCount > 0,
      }}
      counts={{ websites: websiteCount }}
    />
  );
}