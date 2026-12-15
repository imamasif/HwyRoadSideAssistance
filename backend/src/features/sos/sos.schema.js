import { z } from "zod";

export const createSosSchema = z.object({
  motoristName: z.string().min(2).max(120),
  motoristPhone: z.string().min(7).max(40),
  motoristEmail: z.string().email().optional().or(z.literal("")).default(""),
  vehicle: z.object({
    make: z.string().min(1).max(60),
    model: z.string().min(1).max(60),
    year: z.coerce.number().int().min(1960).max(2030),
    color: z.string().min(2).max(40),
    licensePlate: z.string().max(24).default(""),
    drivetrain: z.enum(["FWD", "RWD", "AWD", "4WD", "EV", "UNKNOWN"]).default("AWD"),
    notes: z.string().max(300).default(""),
  }),
  issueType: z.enum([
    "ENGINE_FAILURE",
    "FLAT_TIRE",
    "DEAD_BATTERY",
    "SNOW_DITCH_WINCH",
    "OUT_OF_FUEL",
    "OVERHEATING",
    "ACCIDENT_TOW",
    "LOCKOUT",
    "OTHER",
  ]),
  issueDescription: z.string().max(500).default(""),
  issueTypes: z.array(z.string().max(60)).optional().default([]),
  pickup: z.object({
    lat: z.coerce.number().min(-90).max(90),
    lng: z.coerce.number().min(-180).max(180),
    address: z.string().min(3).max(220),
    highwayNote: z.string().max(200).default(""),
  }),
  dropoff: z.object({
    lat: z.coerce.number().min(-90).max(90),
    lng: z.coerce.number().min(-180).max(180),
    address: z.string().min(3).max(220),
    mechanicCode: z.string().max(40).default(""),
    mechanicName: z.string().max(140).default(""),
  }),
  searchRadiusKm: z.coerce.number().min(10).max(300).default(100),
  hasFamilyWithKids: z.boolean().default(false),
  kidsCount: z.coerce.number().int().min(0).max(12).default(0),
  weatherCondition: z.enum(["CLEAR", "RAIN_FOG", "SNOW_WINDY", "BLIZZARD_BLACK_ICE"]).default("CLEAR"),
  roadsideCoverage: z
    .object({
      provider: z
        .enum([
          "NONE",
          "CAA",
          "AAA",
          "VISA_INFINITE",
          "MASTERCARD_WORLD_ELITE",
          "AMEX_PLATINUM",
          "CANADIAN_TIRE_TRIANGLE",
        ])
        .default("NONE"),
      membershipId: z.string().max(80).default(""),
    })
    .default({ provider: "NONE", membershipId: "" }),
});

export const listSosQuerySchema = z.object({
  status: z
    .enum([
      "ALL",
      "OPEN_FOR_BIDS",
      "EN_ROUTE_TO_PICKUP",
      "ARRIVED_AT_VEHICLE",
      "TOWING_TO_DROPOFF",
      "COMPLETED",
      "CANCELLED",
    ])
    .default("ALL"),
  providerCode: z.string().max(40).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().min(5).max(300).optional(),
});

export const updateTrackingLocationSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  speedKmh: z.coerce.number().min(5).max(140).default(72),
  phase: z
    .enum(["EN_ROUTE_TO_PICKUP", "ARRIVED_AT_VEHICLE", "TOWING_TO_DROPOFF", "COMPLETED"])
    .optional(),
});

export const stepTrackingSchema = z.object({
  stepFraction: z.coerce.number().min(0.05).max(1).default(0.22),
});
