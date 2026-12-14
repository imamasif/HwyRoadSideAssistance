import mongoose from "mongoose";

const safetyResourceSchema = new mongoose.Schema(
  {
    resourceCode: { type: String, required: true, unique: true, index: true },
    category: {
      type: String,
      enum: [
        "MOTEL_HOTEL",
        "MASJID",
        "CHURCH",
        "SYNAGOGUE",
        "WARMING_SHELTER",
        "HOSPITAL",
        "COMMUNITY_HELP",
      ],
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    region: { type: String, default: "ON" },
    phone: { type: String, required: true, trim: true },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    isFreeHelp: { type: Boolean, default: false },
    is24Hours: { type: Boolean, default: true },
    kidFamilyFriendly: { type: Boolean, default: true },
    warmShelterAvailable: { type: Boolean, default: true },
    amenities: { type: [String], default: [] }, // Hot tea/water, Kids warm lounge, Free winter blankets, Parking
    notes: { type: String, default: "" },
    estimatedNightlyRate: { type: Number, default: 0 }, // 0 for free community / faith / warming centers
  },
  { timestamps: true }
);

export const SafetyResourceModel =
  mongoose.models.HwySafetyResource ||
  mongoose.model("HwySafetyResource", safetyResourceSchema, "hwy_safety_resources");
