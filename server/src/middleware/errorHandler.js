import { env } from '../config/env.js';

/**
 * Centralized Express error-handling middleware.
 * Formats errors consistently, sanitizes responses in production, and prevents leaking sensitive stack traces.
 */
export function errorHandler(err, req, res, _next) {
  const isPayloadTooLarge = err.type === 'entity.too.large' || err.statusCode === 413 || err.status === 413;
  const statusCode = isPayloadTooLarge
    ? 413
    : err.statusCode || (res.statusCode !== 200 ? res.statusCode : 500);

  const isOperational = Boolean(err.isOperational || isPayloadTooLarge);
  const message = isPayloadTooLarge
    ? 'Request payload exceeds the 100kb limit.'
    : isOperational
      ? err.message
      : 'An unexpected error occurred. Please try again.';
  const code = isPayloadTooLarge ? 'PAYLOAD_TOO_LARGE' : err.code || 'INTERNAL_ERROR';

  const errorResponse = {
    success: false,
    error: {
      message,
      code,
      ...(err.isOperational && err.issues && { issues: err.issues }),
      ...(env.NODE_ENV === 'development' && {
        detail: err.message,
        stack: err.stack,
      }),
    },
  };

  if (statusCode >= 500) {
    const reqTag = req.id ? ` [reqId=${req.id}]` : '';
    console.error(`[ERROR]${reqTag} ${req.method} ${req.originalUrl}:`, err);
  }

  res.status(statusCode).json(errorResponse);
}
