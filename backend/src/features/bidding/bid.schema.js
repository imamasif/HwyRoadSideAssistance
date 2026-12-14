import { z } from "zod";

export const submitBidSchema = z.object({
  sosCode: z.string().min(4).max(40),
  providerCode: z.string().min(4).max(40),
  bidPrice: z.coerce.number().min(20).max(5000),
  etaMinutes: z.coerce.number().int().min(3).max(360).optional(),
  includesWinch: z.boolean().default(false),
  includesWarmCabSeats: z.coerce.number().int().min(0).max(6).default(2),
  acceptsCaaReimbursement: z.boolean().default(true),
  notes: z.string().max(400).default(""),
});
