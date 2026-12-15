export function buildAlertListResponse(alerts) {
  return {
    success: true,
    total: alerts.length,
    unreadCount: alerts.filter((a) => !a.readAt).length,
    alerts,
  };
}

export function buildTowFeedResponse({
  provider,
  wonDispatches,
  incomingSosCalls,
  alerts,
}) {
  return {
    success: true,
    syncedAt: new Date().toISOString(),
    provider,
    counts: {
      wonDispatches: wonDispatches.length,
      incomingSosCalls: incomingSosCalls.length,
      unreadAlerts: alerts.filter((a) => !a.readAt).length,
    },
    wonDispatches,
    incomingSosCalls,
    alerts,
  };
}
