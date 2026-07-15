import jwt from "jsonwebtoken";

/**
 * Issues the JWT returned to the client on register/login. This is the
 * exact token the Next.js frontend stores as `session.accessToken` (see
 * the NextAuth Credentials provider in the client) and sends back as
 * `Authorization: Bearer <token>` on every request afterwards.
 */
const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

export default generateToken;
