export class AppError extends Error {
  constructor(message, statusCode = 400, code = "BAD_REQUEST", details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(message, 404, "NOT_FOUND");
  }
}

export class ConflictError extends AppError {
  constructor(message = "Conflict") {
    super(message, 409, "CONFLICT");
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required") {
    super(message, 401, "UNAUTHORIZED");
  }
}

export function errorHandler(err, _req, res, _next) {
  const status = err.statusCode || 500;
  const payload = {
    success: false,
    code: err.code || (status === 500 ? "INTERNAL_ERROR" : "ERROR"),
    message: err.message || "Unexpected server error",
  };
  if (err.details) payload.details = err.details;
  if (status >= 500) {
    console.error("[API ERROR]", err);
  }
  res.status(status).json(payload);
}
