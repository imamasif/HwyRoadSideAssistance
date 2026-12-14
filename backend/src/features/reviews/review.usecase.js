import crypto from "node:crypto";
import { AppError, ConflictError, NotFoundError } from "../../shared/errors.js";
import { providerRepository } from "../providers/provider.repository.js";
import { sosRepository } from "../sos/sos.repository.js";
import { buildReviewCreatedResponse, buildReviewListResponse } from "./review.dto.js";
import { mapReviewToDto } from "./review.mapper.js";
import { reviewRepository } from "./review.repository.js";

export const reviewUseCase = {
  async list({ providerCode, sosCode }) {
    const filter = {};
    if (providerCode) filter.providerCode = providerCode;
    if (sosCode) filter.sosCode = sosCode;
    const docs = await reviewRepository.findAll(filter);
    return buildReviewListResponse(docs.map(mapReviewToDto));
  },

  async create(payload) {
    const sos = await sosRepository.findByCode(payload.sosCode);
    if (!sos) throw new NotFoundError(`SOS request ${payload.sosCode} not found`);
    if (!sos.lockedBid?.providerCode) {
      throw new AppError("Cannot review an SOS request that does not have a locked tow truck.", 400);
    }

    const existing = await reviewRepository.findBySosCode(payload.sosCode);
    if (existing) {
      throw new ConflictError("A review has already been submitted for this rescue.");
    }

    const reviewCode = `REV-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const created = await reviewRepository.create({
      reviewCode,
      sosCode: sos.sosCode,
      providerCode: sos.lockedBid.providerCode,
      providerName: sos.lockedBid.providerName,
      reviewerName: payload.reviewerName,
      overallRating: payload.overallRating,
      responseSpeedRating: payload.responseSpeedRating,
      professionalismRating: payload.professionalismRating,
      fairPricingRating: payload.fairPricingRating,
      wouldRecommend: payload.wouldRecommend,
      comment: payload.comment,
    });

    // Recompute provider's aggregate rating from stored reviews
    const allProviderReviews = await reviewRepository.findByProviderCode(sos.lockedBid.providerCode);
    const avgRating = Number(
      (
        allProviderReviews.reduce((acc, r) => acc + Number(r.overallRating), 0) /
        Math.max(1, allProviderReviews.length)
      ).toFixed(2)
    );

    await providerRepository.updateRatingStats(
      sos.lockedBid.providerCode,
      avgRating,
      allProviderReviews.length
    );
    await sosRepository.updateByCode(sos.sosCode, { reviewSubmitted: true });

    return buildReviewCreatedResponse({
      review: mapReviewToDto(created),
      updatedProviderRating: avgRating,
      updatedReviewCount: allProviderReviews.length,
    });
  },
};
