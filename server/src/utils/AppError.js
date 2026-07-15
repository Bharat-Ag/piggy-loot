/**
 * An error with an HTTP status attached, so `throw new AppError("...", 404)`
 * anywhere in a controller results in the right status code once it reaches
 * `middleware/error.middleware.js`, instead of always defaulting to 500.
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

export default AppError;
