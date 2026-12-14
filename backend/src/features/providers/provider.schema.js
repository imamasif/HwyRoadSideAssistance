import { z } from "zod";

export const createProviderSchema = z.object({
  type: z.enum(["TOW_TRUCK", "MECHANIC", "ROADSIDE_TECH"]),
  brandChain: z.string().trim().max(80).optional().default("Independent"),
  businessName: z.string().trim().min(2).max(140),
  contactName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(40),
  email: z.string().trim().email().optional().or(z.literal("")).default(""),
  address: z.string().trim().min(3).max(200),
  city: z.string().trim().min(2).max(80),
  region: z.string().trim().max(20).optional().default("ON"),
  country: z.string().trim().max(10).optional().default("CA"),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  cellTrackingEnabled: z.boolean().optional().default(true),
  serviceRadiusKm: z.coerce.number().min(10).max(400).optional().default(120),
  is24Hours: z.boolean().optional().default(true),
  workingHours: z.string().trim().max(100).optional().default("Open 24/7"),
  truckType: z.string().trim().max(80).optional().default("Flatbed Tow Truck"),
  truckPlate: z.string().trim().max(24).optional().default(""),
  servicesOffered: z.array(z.string().trim()).optional().default([]),
  acceptsCaaAaa: z.boolean().optional().default(true),
  acceptsCreditCardRoadside: z.boolean().optional().default(true),
  baseHookFee: z.coerce.number().min(0).max(1000).optional().default(85),
  perKmRate: z.coerce.number().min(0).max(50).optional().default(3.25),
});

export const updateLiveGpsSchema = z.object({
  cellTrackingEnabled: z.boolean(),
  lat: z.coerce.number().min(-90).max(90).nullable().optional(),
  lng: z.coerce.number().min(-180).max(180).nullable().optional(),
  isAvailable: z.boolean().optional(),
});

export const nearbyProvidersQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().min(5).max(500).optional().default(100),
  type: z.enum(["ALL", "TOW_TRUCK", "MECHANIC", "ROADSIDE_TECH"]).optional().default("ALL"),
  weather: z.string().optional().default("CLEAR"),
});
