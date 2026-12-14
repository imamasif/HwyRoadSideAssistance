import mongoose from "mongoose";

const towBidSchema = new mongoose.Schema(
  {
    bidCode: { type: String, required: true, unique: true, index: true },
    sosCode: { type: String, required: true, index: true },
    providerCode: { type: String, required: true, index: true },
    providerName: { type: String, required: true },
    driverName: { type: String, required: true },
    driverPhone: { type: String, required: true },
    providerRating: { type: Number, default: 4.8 },
    truckType: { type: String, default: "Flatbed Tow Truck" },
    truckPlate: { type: String, default: "" },
    towStartLocation: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      locationSource: { type: String, default: "HOME_BASE" },
    },
    distanceToPickupKm: { type: Number, required: true },
    bidPrice: { type: Number, required: true },
    etaMinutes: { type: Number, required: true },
    includesWinch: { type: Boolean, default: false },
    includesWarmCabSeats: { type: Number, default: 2 },
    acceptsCaaReimbursement: { type: Boolean, default: true },
    notes: { type: String, default: "" },
    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "NOT_SELECTED", "WITHDRAWN"],
      default: "PENDING",
      index: true,
    },
  },
  { timestamps: true }
);

export const TowBidModel =
  mongoose.models.HwyTowBid || mongoose.model("HwyTowBid", towBidSchema, "hwy_tow_bids");
