/**
 * Standardized Application Errors and Global Error Handler Middleware
 */

export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_SERVER_ERROR', details = null) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed', details = null) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required', details = null) {
    super(message, 401, 'UNAUTHORIZED', details);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Access forbidden. Insufficient permissions.', details = null) {
    super(message, 403, 'FORBIDDEN', details);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found', details = null) {
    super(message, 404, 'NOT_FOUND', details);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict detected', details = null) {
    super(message, 409, 'CONFLICT', details);
  }
}

/**
 * Express Global Error Handling Middleware
 */
export function errorHandler(err, req, res, _next) {
  const requestId = req.id || req.headers['x-request-id'] || 'req-unknown';
  const timestamp = new Date().toISOString();

  // 1. Handle CORS Policy Violations
  if (err.message && err.message.includes('CORS')) {
    return res.status(403).json({
      success: false,
      error: 'CORS policy: Access from this origin is forbidden.',
      code: 'CORS_FORBIDDEN',
      requestId,
      timestamp
    });
  }

  // 2. Handle Zod Schema Validation Errors
  if (err.name === 'ZodError') {
    const formattedIssues = (err.issues || []).map(issue => ({
      field: issue.path.join('.'),
      message: issue.message,
      code: issue.code
    }));

    const primaryMessage = formattedIssues.length > 0 
      ? `Validation error: ${formattedIssues[0].field} - ${formattedIssues[0].message}`
      : 'Invalid request payload.';

    return res.status(400).json({
      success: false,
      error: primaryMessage,
      code: 'VALIDATION_ERROR',
      details: formattedIssues,
      requestId,
      timestamp
    });
  }

  // 2. Handle Custom Operational AppErrors
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.message,
      code: err.code,
      details: err.details,
      requestId,
      timestamp
    });
  }

  // 3. Handle JSON Body Parsing Errors
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: 'Malformed JSON payload in request body.',
      code: 'MALFORMED_JSON',
      requestId,
      timestamp
    });
  }

  // 4. Handle Unexpected Server Exceptions
  console.error(`[Unhandled Server Error] [${requestId}]`, {
    method: req.method,
    url: req.originalUrl,
    error: err.message,
    stack: err.stack
  });

  const isProd = process.env.NODE_ENV === 'production';
  return res.status(500).json({
    success: false,
    error: isProd ? 'Internal server error occurred. Please contact technical administration.' : err.message,
    code: 'INTERNAL_SERVER_ERROR',
    details: isProd ? undefined : err.stack,
    requestId,
    timestamp
  });
}
