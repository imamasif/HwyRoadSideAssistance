import { z } from "zod";

export const listAlertsQuerySchema = z.object({
  providerCode: z.string().max(40).optional(),
  sosCode: z.string().max(40).optional(),
  unreadOnly: z
    .union([z.boolean(), z.string()])
    .transform((v) => v === true || v === "true" || v === "1")
    .default(false),
});

export const towFeedQuerySchema = z.object({
  radiusKm: z.coerce.number().min(10).max(500).default(200),
});
