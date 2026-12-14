import { z } from "zod";

export const nearbySafetyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().min(5).max(300).default(100),
  category: z
    .enum([
      "ALL",
      "MOTEL_HOTEL",
      "MASJID",
      "CHURCH",
      "SYNAGOGUE",
      "WARMING_SHELTER",
      "HOSPITAL",
      "COMMUNITY_HELP",
    ])
    .default("ALL"),
  hasSmallKids: z
    .union([z.boolean(), z.string()])
    .transform((v) => v === true || v === "true" || v === "1")
    .default(false),
  weather: z.enum(["CLEAR", "RAIN_FOG", "SNOW_WINDY", "BLIZZARD_BLACK_ICE"]).default("CLEAR"),
});

export const createSafetyResourceSchema = z.object({
  category: z.enum([
    "MOTEL_HOTEL",
    "MASJID",
    "CHURCH",
    "SYNAGOGUE",
    "WARMING_SHELTER",
    "HOSPITAL",
    "COMMUNITY_HELP",
  ]),
  name: z.string().min(2).max(140),
  address: z.string().min(4).max(200),
  city: z.string().min(2).max(80),
  region: z.string().max(40).default("ON"),
  phone: z.string().min(7).max(40),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  isFreeHelp: z.boolean().default(true),
  is24Hours: z.boolean().default(true),
  kidFamilyFriendly: z.boolean().default(true),
  warmShelterAvailable: z.boolean().default(true),
  amenities: z.array(z.string()).default([]),
  notes: z.string().max(400).default(""),
  estimatedNightlyRate: z.coerce.number().min(0).max(2000).default(0),
});
