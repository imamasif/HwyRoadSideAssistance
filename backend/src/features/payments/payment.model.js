import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    paymentCode: { type: String, required: true, unique: true, index: true },
    sosCode: { type: String, required: true, index: true },
    bidCode: { type: String, required: true },
    providerCode: { type: String, required: true },
    providerName: { type: String, required: true },
    payerName: { type: String, required: true },
    paymentMethod: {
      type: String,
      enum: ["CREDIT_CARD", "DEBIT_VISA", "APPLE_PAY", "GOOGLE_PAY", "CAA_DIRECT_CLAIM"],
      default: "CREDIT_CARD",
    },
    cardBrand: { type: String, default: "Visa" },
    cardLast4: { type: String, default: "4242" },
    region: { type: String, default: "ON" },
    currency: { type: String, default: "CAD" },
    towBidAmount: { type: Number, required: true },
    dispatchFee: { type: Number, required: true },
    taxLabel: { type: String, default: "HST (13%)" },
    taxAmount: { type: Number, required: true },
    tipAmount: { type: Number, default: 0 },
    totalCharged: { type: Number, required: true },
    roadsideCoverageProvider: { type: String, default: "NONE" },
    membershipId: { type: String, default: "" },
    estimatedReimbursementAmount: { type: Number, default: 0 },
    claimReferenceCode: { type: String, default: "" },
    status: {
      type: String,
      enum: ["PAID", "REFUNDED"],
      default: "PAID",
    },
  },
  { timestamps: true }
);

export const PaymentModel =
  mongoose.models.HwyPayment || mongoose.model("HwyPayment", paymentSchema, "hwy_payments");
