export function buildReviewListResponse(reviews) {
  return {
    success: true,
    total: reviews.length,
    reviews,
  };
}

export function buildReviewCreatedResponse({ review, updatedProviderRating, updatedReviewCount }) {
  return {
    success: true,
    message: "Thank you for your rescue review! Your feedback helps keep roadside providers accountable.",
    review,
    providerStats: {
      providerCode: review.providerCode,
      rating: updatedProviderRating,
      reviewCount: updatedReviewCount,
    },
  };
}
