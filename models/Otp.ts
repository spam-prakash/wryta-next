
import { Schema, model, models } from "mongoose";

const OtpSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    purpose: {
      type: String,
      required: true,
      enum: ["verification", "password-reset", "account-restore"],
    },

    otpHash: {
      type: String,
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    attempts: {
      type: Number,
      default: 0,
    },
    lastSentAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// One active OTP per email and purpose
OtpSchema.index(
  { email: 1, purpose: 1 },
  { unique: true }
);

// Automatically remove expired OTP documents
OtpSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const Otp = models.Otp || model("Otp", OtpSchema);

export default Otp;
