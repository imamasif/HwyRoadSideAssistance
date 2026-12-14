export function buildBidListResponse(sosCode, bids) {
  const lowestPrice = bids.length ? Math.min(...bids.map((b) => b.bidPrice)) : null;
  const fastestEta = bids.length ? Math.min(...bids.map((b) => b.etaMinutes)) : null;
  return {
    success: true,
    sosCode,
    totalBids: bids.length,
    lowestPrice,
    fastestEta,
    bids,
  };
}

export function buildCommitBidResponse({ sos, winningBid }) {
  return {
    success: true,
    message: `Tow Truck ${winningBid.providerName} locked and dispatched! Live GPS tracking is now active.`,
    winningBid,
    sos,
  };
}
