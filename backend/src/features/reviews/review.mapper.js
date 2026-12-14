export function mapReviewToDto(doc) {
  const r = typeof doc.toObject === "function" ? doc.toObject() : doc;
  return {
    id: String(r._id),
    reviewCode: r.reviewCode,
    sosCode: r.sosCode,
    providerCode: r.providerCode,
    providerName: r.providerName,
    reviewerName: r.reviewerName,
    overallRating: Number(r.overallRating),
    responseSpeedRating: Number(r.responseSpeedRating),
    professionalismRating: Number(r.professionalismRating),
    fairPricingRating: Number(r.fairPricingRating),
    wouldRecommend: Boolean(r.wouldRecommend),
    comment: r.comment || "",
    createdAt: r.createdAt,
  };
}
