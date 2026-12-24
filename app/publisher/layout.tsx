import { Suspense } from "react";
import { PublisherSidebar } from "@/components/publisher/PublisherSidebar";
import { requireRole } from "@/lib/auth";
import { getCollaborationResponseWindowStart } from "@/lib/collaboration-request-policy";
import { prisma } from "@/lib/prisma";

export default function PublisherLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="h-screen bg-[#f3f7f4]" />}>
      <ProtectedPublisherLayout>{children}</ProtectedPublisherLayout>
    </Suspense>
  );
}

async function ProtectedPublisherLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("PUBLISHER");
  const [profile, websiteCount, orderCount, requestCount] = await Promise.all([
    prisma.publisherProfile.findUnique({
      where: { userId: user.id },
      select: { publisherName: true },
    }),
    prisma.publisherWebsite.count({
      where: { publisherProfile: { userId: user.id } },
    }),
    prisma.order.count({
      where: { website: { publisherProfile: { userId: user.id } } },
    }),
    prisma.collaborationRequest.count({
      where: {
        status: "PENDING",
        createdAt: { gte: getCollaborationResponseWindowStart() },
        website: { publisherProfile: { userId: user.id } },
      },
    }),
  ]);

  return (
    <PublisherSidebar
      user={user}
      organization={profile?.publisherName || undefined}
      websiteCount={websiteCount}
      orderCount={orderCount}
      requestCount={requestCount}
    >
      {children}
    </PublisherSidebar>
  );
}