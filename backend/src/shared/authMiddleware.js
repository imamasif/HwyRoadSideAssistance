import { authRepository } from "../features/auth/auth.repository.js";
import { UnauthorizedError } from "./errors.js";

export function extractBearerToken(req) {
  const hdr = req.headers.authorization || "";
  if (hdr.toLowerCase().startsWith("bearer ")) {
    return hdr.slice(7).trim();
  }
  return null;
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (token) {
      const user = await authRepository.findUserByToken(token);
      if (user) {
        req.user = user;
        req.token = token;
      }
    }
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) throw new UnauthorizedError("Please sign in to perform this action.");
    const user = await authRepository.findUserByToken(token);
    if (!user) throw new UnauthorizedError("Session expired or invalid. Please sign in again.");
    req.user = user;
    req.token = token;
    return next();
  } catch (err) {
    return next(err);
  }
}
