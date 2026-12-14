import { SafetyResourceModel } from "./safety.model.js";

export const safetyRepository = {
  async findAll(filter = {}) {
    return SafetyResourceModel.find(filter).sort({ isFreeHelp: -1, name: 1 });
  },

  async create(data) {
    return SafetyResourceModel.create(data);
  },
};
