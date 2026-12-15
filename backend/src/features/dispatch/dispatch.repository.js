import { DispatchAlertModel } from "./dispatch.model.js";

export const dispatchRepository = {
  async create(data) {
    return DispatchAlertModel.create(data);
  },

  async findAll(filter = {}, limit = 50) {
    return DispatchAlertModel.find(filter).sort({ createdAt: -1 }).limit(limit);
  },

  async markRead(alertCode) {
    return DispatchAlertModel.findOneAndUpdate(
      { alertCode },
      { $set: { readAt: new Date() } },
      { new: true }
    );
  },
};
