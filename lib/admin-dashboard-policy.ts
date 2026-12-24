export function getAdminDashboardTimeBounds(now = new Date()) {
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const paymentAttentionCutoff = new Date(now.getTime() - 40 * 60 * 1000);
  return { monthStart, paymentAttentionCutoff };
}

export function getAgeInDays(date: Date, now = new Date()) {
  return Math.max(0, Math.floor((now.getTime() - date.getTime()) / (24 * 60 * 60 * 1000)));
}
