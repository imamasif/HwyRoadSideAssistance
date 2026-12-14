import { SessionModel, UserModel } from "./auth.model.js";
import { mapUserToDto } from "./auth.mapper.js";

export const authRepository = {
  async findByEmail(email) {
    return UserModel.findOne({ email: String(email).toLowerCase().trim() });
  },

  async findById(id) {
    return UserModel.findById(id);
  },

  async createUser(data) {
    return UserModel.create(data);
  },

  async createSession(userId, token, ttlDays = 7) {
    const expiresAt = new Date(Date.now() + ttlDays * 86400 * 1000);
    return SessionModel.create({ userId, token, expiresAt });
  },

  async findUserByToken(token) {
    const sess = await SessionModel.findOne({ token, expiresAt: { $gt: new Date() } }).populate("userId");
    if (!sess || !sess.userId) return null;
    return mapUserToDto(sess.userId);
  },

  async deleteSession(token) {
    if (!token) return;
    await SessionModel.deleteOne({ token });
  },

  async listDemoAccounts() {
    const users = await UserModel.find().sort({ createdAt: 1 }).limit(8);
    return users.map(mapUserToDto);
  },
};
