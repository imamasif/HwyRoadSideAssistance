import crypto from "crypto";

const ITERATIONS = 100000;
const KEYLEN = 32;
const DIGEST = "sha256";

export function hashPassword(password, salt = null) {
  const saltHex = salt || crypto.randomBytes(16).toString("hex");
  const derived = crypto.pbkdf2Sync(String(password), saltHex, ITERATIONS, KEYLEN, DIGEST).toString("hex");
  return `pbkdf2_sha256$${saltHex}$${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes("$")) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "pbkdf2_sha256") return false;
  const candidate = hashPassword(password, parts[1]).split("$")[2];
  return crypto.timingSafeEqual(Buffer.from(candidate, "hex"), Buffer.from(parts[2], "hex"));
}

export function generateToken() {
  return crypto.randomBytes(32).toString("base64url");
}
