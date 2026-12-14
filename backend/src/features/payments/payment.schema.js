import { z } from "zod";

export const checkoutPaymentSchema = z.object({
  sosCode: z.string().min(4).max(40),
  payerName: z.string().min(2).max(120),
  paymentMethod: z
    .enum(["CREDIT_CARD", "DEBIT_VISA", "APPLE_PAY", "GOOGLE_PAY", "CAA_DIRECT_CLAIM"])
    .default("CREDIT_CARD"),
  cardNumber: z.string().min(4).max(25).default("4242424242424242"),
  cardExpiry: z.string().max(10).default("12/28"),
  cardBrand: z.string().max(30).default("Visa"),
  region: z.string().max(10).default("ON"),
  tipAmount: z.coerce.number().min(0).max(500).default(0),
  roadsideCoverageProvider: z
    .enum([
      "NONE",
      "CAA",
      "AAA",
      "VISA_INFINITE",
      "MASTERCARD_WORLD_ELITE",
      "AMEX_PLATINUM",
      "CANADIAN_TIRE_TRIANGLE",
    ])
    .optional(),
  membershipId: z.string().max(80).optional(),
});
