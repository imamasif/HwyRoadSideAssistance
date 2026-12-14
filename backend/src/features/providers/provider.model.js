import mongoose from "mongoose";

const providerSchema = new mongoose.Schema(
  {
    providerCode: { type: String, required: true, unique: true, index: true },
    type: {
      type: String,
      enum: ["TOW_TRUCK", "MECHANIC", "ROADSIDE_TECH"],
      required: true,
      index: true,
    },
    brandChain: {
      type: String,
      default: "Independent", // e.g., "Canadian Tire Auto Service", "Costco Tire Centre", "Midas", "Independent"
    },
    businessName: { type: String, required: true, trim: true },
    contactName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, default: "", lowercase: true, trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    region: { type: String, default: "ON" },
    country: { type: String, default: "CA" },
    homeLocation: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    liveGps: {
      cellTrackingEnabled: { type: Boolean, default: false },
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      updatedAt: { type: Date, default: null },
    },
    serviceRadiusKm: { type: Number, default: 120 },
    is24Hours: { type: Boolean, default: true },
    workingHours: { type: String, default: "Open 24/7" },
    truckType: { type: String, default: "Flatbed & Wheel-Lift" }, // For tow trucks
    truckPlate: { type: String, default: "" },
    servicesOffered: { type: [String], default: [] }, // Flatbed Tow, Winch-Out, Boost, Tire Change, Engine Diagnostics, Brakes, Alternator
    acceptsCaaAaa: { type: Boolean, default: true },
    acceptsCreditCardRoadside: { type: Boolean, default: true },
    baseHookFee: { type: Number, default: 85 },
    perKmRate: { type: Number, default: 3.25 },
    rating: { type: Number, default: 4.8 },
    reviewCount: { type: Number, default: 0 },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const ProviderModel =
  mongoose.models.HwyProvider || mongoose.model("HwyProvider", providerSchema, "hwy_providers");
