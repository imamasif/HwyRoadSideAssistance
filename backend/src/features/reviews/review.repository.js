import { ReviewModel } from "./review.model.js";

export const reviewRepository = {
  async create(data) {
    return ReviewModel.create(data);
  },

  async findAll(filter = {}) {
    return ReviewModel.find(filter).sort({ createdAt: -1 });
  },

  async findBySosCode(sosCode) {
    return ReviewModel.findOne({ sosCode });
  },

  async findByProviderCode(providerCode) {
    return ReviewModel.find({ providerCode });
  },
};
