import Notification from "../models/notification.model.js";
import Wallet from "../models/wallet.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import AppError from "../utils/AppError.js";

const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;

const toPublicNotification = (notification) => ({
  id: notification._id,
  type: notification.type,
  walletId: notification.wallet ?? undefined,
  message: notification.message,
  read: notification.read,
  createdAt: notification.createdAt,
});

/**
 * Brings this user's jar-deadline notifications up to date: creates one for
 * each jar that's newly overdue/due-soon, and removes any that no longer
 * apply (target met, date pushed out, or the jar itself deleted).
 */
async function syncJarNotifications(userId) {
  const jars = await Wallet.find({ user: userId });
  const now = Date.now();

  const relevant = [];
  for (const jar of jars) {
    if (jar.isTargetMet()) continue;

    const difference = new Date(jar.targetDate).getTime() - now;
    const target = new Date(jar.targetDate).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    if (difference <= 0) {
      relevant.push({
        wallet: jar._id,
        type: "JAR_OVERDUE",
        message: `"${jar.name}" was due on ${target}`,
      });
    } else if (difference <= TWO_DAYS_MS) {
      relevant.push({
        wallet: jar._id,
        type: "JAR_DUE_SOON",
        message: `"${jar.name}" is due ${target}`,
      });
    }
  }

  // Upsert without resetting `read` for ones that already exist.
  for (const item of relevant) {
    await Notification.findOneAndUpdate(
      { user: userId, wallet: item.wallet, type: item.type },
      { $setOnInsert: { user: userId, message: item.message, read: false } },
      { upsert: true, setDefaultsOnInsert: true }
    );
  }

  // Drop notifications for jars that no longer match any relevant condition
  // (target met, date pushed out, or the jar was deleted/withdrawn/cancelled).
  const relevantKeys = new Set(relevant.map((item) => `${item.wallet}:${item.type}`));
  const existing = await Notification.find({ user: userId, wallet: { $ne: null } });
  const staleIds = existing
    .filter((notification) => !relevantKeys.has(`${notification.wallet}:${notification.type}`))
    .map((notification) => notification._id);

  if (staleIds.length > 0) {
    await Notification.deleteMany({ _id: { $in: staleIds } });
  }
}

/**
 * GET /api/notifications
 */
const getNotifications = asyncHandler(async (req, res) => {
  await syncJarNotifications(req.user._id);

  const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    message: "Notifications fetched successfully",
    notifications: notifications.map(toPublicNotification),
  });
});

/**
 * PATCH /api/notifications/:id/read
 */
const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { read: true },
    { new: true }
  );
  if (!notification) {
    throw new AppError("Notification not found", 404);
  }

  res.status(200).json({
    success: true,
    message: "Notification marked as read",
    notification: toPublicNotification(notification),
  });
});

/**
 * POST /api/notifications/read-all
 */
const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });

  res.status(200).json({
    success: true,
    message: "All notifications marked as read",
  });
});

export { getNotifications, markNotificationRead, markAllNotificationsRead };
