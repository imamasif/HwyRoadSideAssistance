import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    userCode: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, default: "", trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["MOTORIST", "TOW_OPERATOR", "MECHANIC", "ADMIN"],
      default: "MOTORIST",
    },
    roadsideMembership: {
      provider: {
        type: String,
        enum: ["NONE", "CAA_BASIC", "CAA_PLUS", "CAA_PREMIER", "AAA", "VISA_INFINITE", "MASTERCARD_WORLD_ELITE", "AMEX_PLATINUM", "TD_AUTO_CLUB"],
        default: "NONE",
      },
      memberNumber: { type: String, default: "" },
    },
    defaultVehicle: {
      make: { type: String, default: "" },
      model: { type: String, default: "" },
      year: { type: Number, default: 2022 },
      color: { type: String, default: "" },
      plate: { type: String, default: "" },
    },
    linkedProviderCode: { type: String, default: "" },
  },
  { timestamps: true }
);

const sessionSchema = new mongoose.Schema(
  {
    token: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "HwyUser", required: true },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

export const UserModel =
  mongoose.models.HwyUser || mongoose.model("HwyUser", userSchema, "hwy_users");
export const SessionModel =
  mongoose.models.HwySession || mongoose.model("HwySession", sessionSchema, "hwy_sessions");
