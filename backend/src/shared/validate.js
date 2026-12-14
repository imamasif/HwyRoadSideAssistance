import { AppError } from "./errors.js";

/**
 * Express validation middleware backed by Zod schemas.
 * Validates req.body, req.query, or req.params and attaches parsed data to req.validated.
 */
export function validate(schema, source = "body") {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const issues = result.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      }));
      return next(new AppError(issues[0]?.message || "Validation failed", 400, "VALIDATION_ERROR", issues));
    }
    req.validated = { ...(req.validated || {}), [source]: result.data };
    req[source] = result.data;
    return next();
  };
}
