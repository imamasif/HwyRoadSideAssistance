import { z } from "zod";

export const createReviewSchema = z.object({
  sosCode: z.string().min(4).max(40),
  reviewerName: z.string().min(2).max(120),
  overallRating: z.coerce.number().min(1).max(5),
  responseSpeedRating: z.coerce.number().min(1).max(5).default(5),
  professionalismRating: z.coerce.number().min(1).max(5).default(5),
  fairPricingRating: z.coerce.number().min(1).max(5).default(5),
  wouldRecommend: z.boolean().default(true),
  comment: z.string().max(800).default(""),
});

export const listReviewsQuerySchema = z.object({
  providerCode: z.string().max(40).optional(),
  sosCode: z.string().max(40).optional(),
});
