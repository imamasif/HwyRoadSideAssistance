import { SosRequestModel } from "./sos.model.js";

export const sosRepository = {
  async create(data) {
    return SosRequestModel.create(data);
  },

  async findByCode(sosCode) {
    return SosRequestModel.findOne({ sosCode });
  },

  async findAll(filter = {}) {
    return SosRequestModel.find(filter).sort({ createdAt: -1 });
  },

  async updateByCode(sosCode, updates) {
    return SosRequestModel.findOneAndUpdate({ sosCode }, { $set: updates }, { new: true });
  },

  /**
   * Atomic bid commit lock — guarantees only ONE tow truck bid can lock an OPEN_FOR_BIDS SOS!
   */
  async atomicLockBid(sosCode, lockedBidData, initialTracking) {
    return SosRequestModel.findOneAndUpdate(
      { sosCode, status: "OPEN_FOR_BIDS" },
      {
        $set: {
          status: "EN_ROUTE_TO_PICKUP",
          lockedBid: lockedBidData,
          liveTracking: initialTracking,
        },
      },
      { new: true }
    );
  },
};
