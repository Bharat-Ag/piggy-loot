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

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new AppError("Not authorized, user no longer exists", 401);
  }

  req.user = user;
  next();
});

export { protect };
