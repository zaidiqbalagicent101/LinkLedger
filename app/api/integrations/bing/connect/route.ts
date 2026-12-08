import "server-only";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encryptBingApiKey } from "@/lib/bing-webmaster";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ message: "Sign in to continue." }, { status: 401 });
  if (user.role !== "PUBLISHER") return Response.json({ message: "Publisher access is required." }, { status: 403 });

  const body = await request.json().catch(() => null) as { apiKey?: string } | null;
  const apiKey = body?.apiKey?.trim();
  if (!apiKey) return Response.json({ message: "Enter a Bing Webmaster API key." }, { status: 400 });

  const profile = await prisma.publisherProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (!profile) return Response.json({ message: "Publisher profile not found." }, { status: 404 });

  await prisma.bingWebmasterIntegration.upsert({
    where: { publisherProfileId: profile.id },
    create: { publisherProfileId: profile.id, encryptedApiKey: encryptBingApiKey(apiKey) },
    update: { encryptedApiKey: encryptBingApiKey(apiKey), connectedAt: new Date() },
  });

  return Response.json({ connected: true, message: "Bing Webmaster Tools API key saved." }, { headers: { "Cache-Control": "no-store" } });
}
