export const COLLABORATION_RESPONSE_WINDOW_MS = 5 * 24 * 60 * 60 * 1000;

export function getCollaborationResponseDeadline(createdAt: Date): Date {
  return new Date(createdAt.getTime() + COLLABORATION_RESPONSE_WINDOW_MS);
}

export function isCollaborationRequestExpired(createdAt: Date, now = new Date()): boolean {
  return getCollaborationResponseDeadline(createdAt).getTime() <= now.getTime();
}

export function getCollaborationResponseWindowStart(now = new Date()): Date {
  return new Date(now.getTime() - COLLABORATION_RESPONSE_WINDOW_MS);
}