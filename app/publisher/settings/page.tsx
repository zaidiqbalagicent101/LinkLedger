import { connection } from "next/server";
import { PublisherSettingsClient } from "@/components/publisher/PublisherSettingsClient";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export default async function PublisherSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; notice?: string }>;
}) {
  await connection();
  const user = await requireRole("PUBLISHER");
  const params = await searchParams;
  const session = await getSession();

  const sessions = await prisma.session.findMany({
    where: {
      userId: user.id,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
    select: { id: true, createdAt: true, expiresAt: true },
  });

  return (
    <PublisherSettingsClient
      tab={params.tab === "verification" || params.tab === "notifications" ? params.tab : "security"}
      sessions={sessions}
      currentSessionId={session.sessionId}
    />
  );
}
