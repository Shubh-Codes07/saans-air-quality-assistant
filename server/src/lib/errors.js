/**
 * Operational application error with HTTP status code and machine-readable code.
 * Handled consistently by errorHandler middleware.
 */
export class AppError extends Error {
  /**
   * @param {string} message - User-safe error message
   * @param {number} [statusCode=500] - HTTP status code
   * @param {string} [code='INTERNAL_ERROR'] - Machine-readable error code
   * @param {Array<Object>} [issues] - Optional Zod validation issues
   */
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', issues = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    if (issues) this.issues = issues;
  }
}

