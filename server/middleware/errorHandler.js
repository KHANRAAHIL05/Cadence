/**
 * Consistent JSON error classes and Express error-handling middleware.
 * Every error response uses { error: { message, code } } so the frontend can
 * display reliable, actionable feedback without parsing ad-hoc strings.
 */

import multer from 'multer';

export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Wraps async route handlers so thrown errors are forwarded cleanly to errorHandler.
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Catch-all handler for unknown /api routes.
 */
export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
}

/**
 * Global Express error middleware. Translates Multer, SQLite, and AppError
 * instances into clean JSON without leaking internal stack traces to clients.
 */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: {
          message: 'Uploaded file exceeds the allowed size limit (100 MB for audio, 6 MB for poster).',
          code: 'FILE_TOO_LARGE',
        },
      });
    }
    return res.status(400).json({
      error: {
        message: err.message || 'Invalid file upload request.',
        code: err.code || 'UPLOAD_ERROR',
      },
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        message: err.message,
        code: err.code,
      },
    });
  }

  // Handle SQLite constraint errors gracefully without returning raw SQL text.
  if (err && typeof err.code === 'string' && err.code.startsWith('SQLITE_CONSTRAINT')) {
    return res.status(409).json({
      error: {
        message: 'A database constraint prevented this action (duplicate or invalid reference).',
        code: 'CONFLICT',
      },
    });
  }

  console.error('[Pulse API Error]', err);

  return res.status(500).json({
    error: {
      message: 'Something went wrong on the server. Please try again.',
      code: 'INTERNAL_ERROR',
    },
  });
}
