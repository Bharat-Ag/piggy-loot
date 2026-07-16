import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // Extensible for future event types (e.g. money received) without a
    // schema change - just add to the enum and a sync/creation path for it.
    type: {
      type: String,
      enum: ["JAR_OVERDUE", "JAR_DUE_SOON"],
      required: true,
    },
    wallet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Wallet",
    },
    message: {
      type: String,
      required: true,
    },
    read: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Re-syncing (see wallet.controller.js-style sync in notification.controller.js)
// must not create duplicates for the same jar/type pair.
notificationSchema.index({ user: 1, wallet: 1, type: 1 }, { unique: true });

export default mongoose.model("Notification", notificationSchema);
