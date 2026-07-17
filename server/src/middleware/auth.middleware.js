import jwt from "jsonwebtoken";
import asyncHandler from "../utils/asyncHandler.js";
import AppError from "../utils/AppError.js";
import User from "../models/user.model.js";

/**
 * Guards protected routes (e.g. `GET /api/users/me`). Expects the token
 * issued by `generateToken` on the `Authorization: Bearer <token>` header -
 * exactly what the frontend's axios interceptor attaches automatically
 * (see `client/src/services/api.ts`).
 *
 * On success, attaches the authenticated user to `req.user` (password hash
 * excluded) for downstream handlers to use.
 */
const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    throw new AppError("Not authorized, no token provided", 401);
  }

  const token = authHeader.split(" ")[1];

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new AppError("Not authorized, token is invalid or expired", 401);
  }

  // `passwordChangedAt` is `select: false` (like `password`) - opt it back
  // in here since every request needs to check it.
  const user = await User.findById(decoded.id).select("+passwordChangedAt");
  if (!user) {
    throw new AppError("Not authorized, user no longer exists", 401);
  }

  // JWTs are stateless and can't be revoked individually - this is the
  // actual mechanism behind "logout from other devices". `decoded.iat` is
  // seconds since epoch (the JWT standard unit); `passwordChangedAt` is a
  // JS Date, hence the *1000. Any token issued before the last password
  // change is rejected, even though it hasn't expired yet.
  if (user.passwordChangedAt && decoded.iat * 1000 < user.passwordChangedAt.getTime()) {
    throw new AppError(
      "Your password was changed - please log in again",
      401
    );
  }

  req.user = user;
  next();
});

export { protect };
