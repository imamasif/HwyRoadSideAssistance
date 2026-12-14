import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    reviewCode: { type: String, required: true, unique: true, index: true },
    sosCode: { type: String, required: true, index: true },
    providerCode: { type: String, required: true, index: true },
    providerName: { type: String, required: true },
    reviewerName: { type: String, required: true, trim: true },
    overallRating: { type: Number, min: 1, max: 5, required: true },
    responseSpeedRating: { type: Number, min: 1, max: 5, default: 5 },
    professionalismRating: { type: Number, min: 1, max: 5, default: 5 },
    fairPricingRating: { type: Number, min: 1, max: 5, default: 5 },
    wouldRecommend: { type: Boolean, default: true },
    comment: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

export const ReviewModel =
  mongoose.models.HwyReview || mongoose.model("HwyReview", reviewSchema, "hwy_reviews");
