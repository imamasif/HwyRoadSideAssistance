import mongoose from "mongoose";

const dispatchAlertSchema = new mongoose.Schema(
  {
    alertCode: { type: String, required: true, unique: true, index: true },
    eventType: {
      type: String,
      enum: ["NEW_SOS_NEARBY", "BID_WON", "NEW_BID_RECEIVED"],
      required: true,
      index: true,
    },
    sosCode: { type: String, required: true, index: true },
    providerCode: { type: String, required: true, index: true },
    providerName: { type: String, required: true },
    recipientEmail: { type: String, default: "" },
    distanceKm: { type: Number, default: 0 },
    title: { type: String, required: true },
    message: { type: String, required: true },
    emailDeliveryStatus: {
      type: String,
      enum: ["SENT", "QUEUED_NO_SMTP", "SKIPPED_NO_EMAIL", "FAILED"],
      default: "QUEUED_NO_SMTP",
    },
    emailError: { type: String, default: "" },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const DispatchAlertModel =
  mongoose.models.HwyDispatchAlert ||
  mongoose.model("HwyDispatchAlert", dispatchAlertSchema, "hwy_dispatch_alerts");
