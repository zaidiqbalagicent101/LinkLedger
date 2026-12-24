import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { CartCheckoutFlow } from "@/components/advertiser/CartCheckoutFlow";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type CartSearchParams = { orderId?: string | string[] };

export default async function CartServicePage({
  params,
  searchParams,
}: {
  params: Promise<{ serviceId: string }>;
  searchParams: Promise<CartSearchParams>;
}) {
  await connection();
  const user = await requireRole("ADVERTISER");
  const [{ serviceId }, query] = await Promise.all([params, searchParams]);
  const returnOrderId = Array.isArray(query.orderId) ? query.orderId[0] : query.orderId;

  if (returnOrderId) {
    const order = await prisma.order.findFirst({
      where: {
        id: returnOrderId,
        advertiserId: user.id,
        publisherServiceId: serviceId,
        source: "DIRECT_PURCHASE",
      },
      select: {
        id: true,
        paymentStatus: true,
        paymentCapturedAt: true,
        serviceNameSnapshot: true,
        agreedPrice: true,
        agreedCurrency: true,
        originalDeliveryTimeDays: true,
        originalContentWritingIncluded: true,
        originalLinkType: true,
        originalMaximumLinks: true,
        publishingGuidelinesSnapshot: true,
        websiteNameSnapshot: true,
        websiteUrlSnapshot: true,
      },
    });

    if (order) {
      const remainingCartItems = await loadRemainingCartItems(user.id, serviceId);
      return (
        <CartCheckoutFlow
          serviceId={serviceId}
          serviceName={order.serviceNameSnapshot}
          price={Number(order.agreedPrice)}
          currency={order.agreedCurrency}
          deliveryTimeDays={order.originalDeliveryTimeDays}
          contentWritingIncluded={order.originalContentWritingIncluded}
          linkType={order.originalLinkType}
          maximumLinks={order.originalMaximumLinks ?? 1}
          publishingGuidelines={order.publishingGuidelinesSnapshot}
          websiteName={order.websiteNameSnapshot}
          websiteUrl={order.websiteUrlSnapshot}
          advertiserEmail={user.email}
          initialOrderId={order.id}
          initialPaymentStatus={order.paymentStatus}
          initialPaidAt={order.paymentCapturedAt?.toISOString()}
          remainingCartItems={remainingCartItems}
        />
      );
    }
  }

  const paidOrder = await prisma.order.findFirst({
    where: {
      advertiserId: user.id,
      publisherServiceId: serviceId,
      source: "DIRECT_PURCHASE",
      paymentStatus: "PAID",
    },
    select: { id: true },
  });
  if (paidOrder) redirect(`/advertiser/cart/${serviceId}?orderId=${paidOrder.id}`);

  const cartItem = await prisma.advertiserCartItem.findFirst({
    where: { advertiserId: user.id, publisherServiceId: serviceId },
    select: {
      publisherService: {
        select: {
          id: true,
          serviceName: true,
          price: true,
          currency: true,
          deliveryTimeDays: true,
          contentWritingIncluded: true,
          linkType: true,
          maximumLinks: true,
          publishingGuidelines: true,
          isActive: true,
          archivedAt: true,
          website: {
            select: {
              id: true,
              websiteName: true,
              websiteUrl: true,
              approvalStatus: true,
            },
          },
        },
      },
    },
  });

  const service = cartItem?.publisherService;
  if (
    !service ||
    !service.isActive ||
    service.archivedAt ||
    service.website.approvalStatus !== "APPROVED"
  ) {
    notFound();
  }

  const remainingCartItems = await loadRemainingCartItems(user.id, serviceId);

  return (
    <CartCheckoutFlow
      serviceId={service.id}
      serviceName={service.serviceName}
      price={Number(service.price)}
      currency={service.currency}
      deliveryTimeDays={service.deliveryTimeDays}
      contentWritingIncluded={service.contentWritingIncluded}
      linkType={service.linkType}
      maximumLinks={service.maximumLinks ?? 1}
      publishingGuidelines={service.publishingGuidelines}
      websiteName={service.website.websiteName}
      websiteUrl={service.website.websiteUrl}
      advertiserEmail={user.email}
      remainingCartItems={remainingCartItems}
    />
  );
}

async function loadRemainingCartItems(advertiserId: string, exceptServiceId: string) {
  const items = await prisma.advertiserCartItem.findMany({
    where: {
      advertiserId,
      publisherServiceId: { not: exceptServiceId },
      publisherService: {
        isActive: true,
        archivedAt: null,
        website: { approvalStatus: "APPROVED" },
      },
    },
    orderBy: { createdAt: "desc" },
    select: {
      publisherService: {
        select: {
          id: true,
          serviceName: true,
          price: true,
          currency: true,
          website: { select: { websiteName: true } },
        },
      },
    },
  });

  return items.map(({ publisherService }) => ({
    serviceId: publisherService.id,
    serviceName: publisherService.serviceName,
    price: Number(publisherService.price),
    currency: publisherService.currency,
    websiteName: publisherService.website.websiteName,
  }));
}