import User from "../models/user.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import AppError from "../utils/AppError.js";
import generateToken from "../utils/generateToken.js";
import { subscribeToUser, publishToUser } from "../utils/sseHub.js";

/** Shape returned for the `user` field on every auth response - never the password hash. */
const toPublicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
});

/**
 * POST /api/auth/register.
 */
const registerUser = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;

  if (!name || !email || !phone || !password) {
    throw new AppError("Name, email, phone and password are all required", 400);
  }

  const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
  if (existingUser) {
    throw new AppError("An account with that email or phone already exists", 409);
  }

  const user = await User.create({ name, email, phone, password });

  res.status(201).json({
    success: true,
    message: "Account created. Check your email for a verification code.",
    user: toPublicUser(user),
  });
});

/**
 * POST /api/auth/login
 * Verifies credentials and returns `{ success, message, user, token }`. This
 * is the exact endpoint NextAuth's Credentials provider calls via
 * `authService.login` in the frontend's `authorize()` callback.
 */
const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError("Email and password are required", 400);
  }

  // `password` is `select: false` on the schema, so it has to be opted
  // back in explicitly here.
  const user = await User.findOne({ email }).select("+password");

  if (!user || !(await user.matchPassword(password))) {
    throw new AppError("Invalid email or password", 401);
  }

  res.status(200).json({
    success: true,
    message: "Logged in successfully",
    user: toPublicUser(user),
    token: generateToken(user._id),
  });
});

/**
 * POST /api/auth/reset-password
 * Sets a new password for the given email.
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new AppError("Email, and new password are all required", 400);
  }

  const user = await User.findOne({ email });
  if (!user) {
    throw new AppError("No account found with that email", 404);
  }

  user.password = password;
  await user.save();

  res.status(200).json({
    success: true,
    message: "Password reset successfully",
    user: toPublicUser(user),
    token: generateToken(user._id),
  });
});

/**
 * GET /api/auth/events
 * Server-Sent Events stream for the authenticated user - a real-time push
 * channel for account-level events. Currently only carries "force-logout"
 * (see `logoutOtherDevices` below), but is generic enough for more later.
 */
const streamAuthEvents = asyncHandler(async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const send = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  send("connected", { message: "Listening for account events" });

  const unsubscribe = subscribeToUser(req.user._id.toString(), ({ type, data }) => {
    send(type, data);
  });

  // Without periodic writes, proxies/load balancers (and some browsers)
  // will silently close an idle connection long before the client notices.
  const heartbeat = setInterval(() => res.write(": heartbeat\n\n"), 25000);

  req.on("close", () => {
    clearInterval(heartbeat);
    unsubscribe();
    res.end();
  });
});

/**
 * POST /api/auth/logout-other-devices
 * Pushes a "force-logout" event to this user's other open SSE connections -
 * the proactive half of the two-option prompt shown after a password change
 * (see `ChangePasswordDialog` on the frontend). Devices that are offline or
 * didn't have this stream open are still caught by `protect`'s
 * `passwordChangedAt` check the next time they make any request - that
 * check is the real security boundary; this endpoint is just the real-time
 * nudge on top of it.
 */
const logoutOtherDevices = asyncHandler(async (req, res) => {
  publishToUser(req.user._id.toString(), {
    type: "force-logout",
    data: { reason: "password-changed" },
  });

  res.status(200).json({
    success: true,
    message: "Other devices will be signed out",
  });
});

export {
  registerUser,
  loginUser,
  resetPassword,
  streamAuthEvents,
  logoutOtherDevices,
};
