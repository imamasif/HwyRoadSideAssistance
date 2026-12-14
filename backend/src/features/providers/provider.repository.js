import { ProviderModel } from "./provider.model.js";

export const providerRepository = {
  async findAll(filter = {}) {
    return ProviderModel.find(filter).sort({ rating: -1, businessName: 1 });
  },

  async findByCode(providerCode) {
    return ProviderModel.findOne({ providerCode });
  },

  async create(data) {
    return ProviderModel.create(data);
  },

  async updateLiveGps(providerCode, updates) {
    return ProviderModel.findOneAndUpdate({ providerCode }, { $set: updates }, { new: true });
  },

  async updateRatingStats(providerCode, rating, reviewCount) {
    return ProviderModel.findOneAndUpdate(
      { providerCode },
      { $set: { rating, reviewCount } },
      { new: true }
    );
  },
};
