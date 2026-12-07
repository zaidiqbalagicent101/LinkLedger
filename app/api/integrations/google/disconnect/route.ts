import "server-only";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ message: "Sign in to continue." }, { status: 401 });
  if (user.role !== "PUBLISHER") {
    return Response.json({ message: "Publisher access is required." }, { status: 403 });
  }

  const profile = await prisma.publisherProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (!profile) return Response.json({ message: "Publisher profile not found." }, { status: 404 });

  await prisma.$transaction([
    prisma.googleSearchConsoleMetric.deleteMany({
      where: { website: { publisherProfileId: profile.id } },
    }),
    prisma.googleSearchConsoleIntegration.deleteMany({
      where: { publisherProfileId: profile.id },
    }),
  ]);
  return Response.json({ disconnected: true }, { headers: { "Cache-Control": "no-store" } });
}