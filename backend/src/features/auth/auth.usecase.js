import crypto from "crypto";
import { ConflictError, UnauthorizedError } from "../../shared/errors.js";
import { generateToken, hashPassword, verifyPassword } from "../../shared/password.js";
import { toAuthResponseDto, toRegisterCommand } from "./auth.dto.js";
import { mapUserToDto } from "./auth.mapper.js";
import { authRepository } from "./auth.repository.js";

export const authUseCase = {
  async register(body) {
    const cmd = toRegisterCommand(body);
    const existing = await authRepository.findByEmail(cmd.email);
    if (existing) {
      throw new ConflictError("An account with this email already exists. Please sign in.");
    }
    const user = await authRepository.createUser({
      userCode: `USR-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      fullName: cmd.fullName,
      email: cmd.email,
      phone: cmd.phone,
      passwordHash: hashPassword(cmd.password),
      role: cmd.role,
      roadsideMembership: cmd.roadsideMembership,
    });
    const token = generateToken();
    await authRepository.createSession(user._id, token);
    return toAuthResponseDto(mapUserToDto(user), token);
  },

  async login({ email, password }) {
    const user = await authRepository.findByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw new UnauthorizedError("Invalid email or password.");
    }
    const token = generateToken();
    await authRepository.createSession(user._id, token);
    return toAuthResponseDto(mapUserToDto(user), token);
  },

  async logout(token) {
    await authRepository.deleteSession(token);
    return { signedOut: true };
  },

  async getDemoAccounts() {
    return authRepository.listDemoAccounts();
  },
};
