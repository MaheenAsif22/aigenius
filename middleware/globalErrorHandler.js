/**
 * Centralized global error handler middleware for Express
 */
function globalErrorHandler(err, req, res, next) {
  const isDev = process.env.NODE_ENV === 'development';

  // 1. Log the full error stack to console — but ONLY if NODE_ENV === 'development'
  if (isDev) {
    console.error(err.stack);
  }

  // 2. Determine status code
  const statusCode = err.statusCode || 500;

  // 3. Determine message
  const message = err.message || "An unexpected error occurred on the server.";

  // 4. Construct the response payload
  const response = {
    status: "error",
    statusCode: statusCode,
    message: message
  };

  // Only include stack trace if NODE_ENV === development
  if (isDev) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

module.exports = globalErrorHandler;
