import User from "../models/user.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import AppError from "../utils/AppError.js";
import generateToken from "../utils/generateToken.js";

/** Shape returned for the `user` field on every response - never the password hash. */
const toPublicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
});

/**
 * GET /api/users/me
 * Returns the authenticated user's own profile. `req.user` is already
 * attached by the `protect` middleware, so this is just a pass-through -
 * no extra database round trip needed.
 */
const getUser = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: "User data fetched successfully",
    user: toPublicUser(req.user),
  });
});

/**
 * PUT /api/users/me
 * Updates the authenticated user's own name/email, and optionally their
 * password. Changing the password requires `currentPassword` - a stolen
 * JWT alone shouldn't be enough to lock the real account owner out.
 */
const updateUser = asyncHandler(async (req, res) => {
  const { name, email, phone, password, currentPassword } = req.body;

  // `req.user` (from `protect`) has no password hash on it (`select:
  // false`), so re-fetch with it - needed both to verify
  // `currentPassword` and so the pre-save hook can re-hash a new one.
  const user = await User.findById(req.user._id).select("+password");

  if (name) user.name = name;
  if (email) user.email = email;
  if (phone) user.phone = phone;

  if (password) {
    if (!currentPassword) {
      throw new AppError(
        "Current password is required to set a new password",
        400
      );
    }
    if (!(await user.matchPassword(currentPassword))) {
      throw new AppError("Current password is incorrect", 401);
    }
    user.password = password;
  }

  await user.save();

  // Changing the password bumps `passwordChangedAt` (see the model's
  // pre-save hook), which invalidates every token issued before now -
  // including the one this very request came in on. Without reissuing one
  // here, the user would be logged out by their own password change.
  const token = password ? generateToken(user._id) : undefined;

  res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    user: toPublicUser(user),
    ...(token && { token }),
  });
});

/**
 * GET /api/users/search?phone=9876543210
 * Finds a person by their complete phone number. Only basic profile details
 * are exposed; email and other account data remain private.
 */
const searchUserByPhone = asyncHandler(async (req, res) => {
  const phone = String(req.query.phone ?? "").trim();

  if (!/^\d{10}$/.test(phone)) {
    throw new AppError("Enter a valid 10-digit phone number", 400);
  }

  const user = await User.findOne({ phone }).select("name phone");
  if (!user) {
    throw new AppError("No user found with that phone number", 404);
  }

  res.status(200).json({
    success: true,
    user: { id: user._id, name: user.name, phone: user.phone },
  });
});

export { getUser, updateUser, searchUserByPhone };
