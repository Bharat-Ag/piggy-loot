/**
 * Wraps an async route handler so any rejected promise (thrown error) is
 * forwarded to `next(err)` instead of crashing the process. Without this,
 * every controller would need its own try/catch just to reach the error
 * middleware in `middleware/error.middleware.js`.
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export default asyncHandler;
