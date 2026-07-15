import User from "../models/user.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import AppError from "../utils/AppError.js";
import generateToken from "../utils/generateToken.js";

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

export {
  registerUser,
  loginUser,
  resetPassword,
};
