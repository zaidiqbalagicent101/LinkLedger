import "server-only";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit } from "@/lib/rate-limit";
import { syncGoogleSearchConsole } from "@/lib/google-search-console";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ message: "Sign in to continue." }, { status: 401 });
  if (user.role !== "PUBLISHER") {
    return Response.json({ message: "Publisher access is required." }, { status: 403 });
  }
  if (!consumeRateLimit(`google-search-console-sync:${user.id}`, 3, 60_000)) {
    return Response.json({ message: "Please wait before syncing again." }, { status: 429 });
  }

  const profile = await prisma.publisherProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (!profile) return Response.json({ message: "Publisher profile not found." }, { status: 404 });

  try {
    const result = await syncGoogleSearchConsole(profile.id);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to sync Google Search Console.";
    return Response.json({ message }, { status: 502 });
  }
}