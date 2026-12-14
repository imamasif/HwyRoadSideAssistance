export function buildSosListResponse(items) {
  return {
    success: true,
    total: items.length,
    requests: items,
  };
}

export function buildSosDetailResponse(sos) {
  return {
    success: true,
    sos,
  };
}

export function buildTrackingResponse(sos) {
  return {
    success: true,
    sosCode: sos.sosCode,
    status: sos.status,
    lockedBid: sos.lockedBid,
    pickup: sos.pickup,
    dropoff: sos.dropoff,
    tracking: sos.liveTracking,
  };
}
