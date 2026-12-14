import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Valid email address required"),
  phone: z.string().trim().max(32).optional().default(""),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
  role: z.enum(["MOTORIST", "TOW_OPERATOR", "MECHANIC"]).optional().default("MOTORIST"),
  roadsideProvider: z
    .enum(["NONE", "CAA_BASIC", "CAA_PLUS", "CAA_PREMIER", "AAA", "VISA_INFINITE", "MASTERCARD_WORLD_ELITE", "AMEX_PLATINUM", "TD_AUTO_CLUB"])
    .optional()
    .default("NONE"),
  memberNumber: z.string().trim().max(40).optional().default(""),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email address required"),
  password: z.string().min(4, "Password is required"),
});
