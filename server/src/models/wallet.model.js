import mongoose from "mongoose";

const walletSchema = new mongoose.Schema(
  {
    // No longer unique - a user can have many goal wallets (Wedding, Trip, ...).
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Wallet name is required"],
      trim: true,
    },
    targetAmount: {
      type: Number,
      required: [true, "Target amount is required"],
      min: [1, "Target amount must be greater than 0"],
    },
    targetDate: {
      type: Date,
      required: [true, "Target date is required"],
    },
    balance: {
      type: Number,
      required: true,
      default: 0,
      min: [0, "Balance cannot go negative"],
    },
    currency: {
      type: String,
      required: true,
      default: "INR",
    },
    // Derived from balance/targetAmount on every write (see the controller) -
    // ACTIVE while saving, COMPLETED once the goal is reached. There's no
    // WITHDRAWN status - withdrawing a completed wallet deletes it outright.
    status: {
      type: String,
      enum: ["ACTIVE", "COMPLETED"],
      default: "ACTIVE",
    },
    // Razorpay `payment_id`s already credited to this wallet - guards
    // against crediting the same payment twice if verify-payment is ever
    // called more than once for it (e.g. a retried request).
    razorpayPaymentIds: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

/** The goal's been saved up, regardless of whether the target date has passed. */
walletSchema.methods.isTargetMet = function isTargetMet() {
  return this.balance >= this.targetAmount;
};

/** Missed the deadline without reaching the goal - the only fix is to push `targetDate` out. */
walletSchema.methods.isOverdue = function isOverdue() {
  return !this.isTargetMet() && this.targetDate < new Date();
};

export default mongoose.model("Wallet", walletSchema);
