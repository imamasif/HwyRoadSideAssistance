import { TowBidModel } from "./bid.model.js";

export const bidRepository = {
  async findBySosCode(sosCode) {
    return TowBidModel.find({ sosCode }).sort({ bidPrice: 1, etaMinutes: 1 });
  },

  async findByCode(bidCode) {
    return TowBidModel.findOne({ bidCode });
  },

  async create(data) {
    return TowBidModel.create(data);
  },

  async markBidAcceptedAndRejectOthers(sosCode, winningBidCode) {
    await TowBidModel.updateMany(
      { sosCode, bidCode: { $ne: winningBidCode } },
      { $set: { status: "NOT_SELECTED" } }
    );
    return TowBidModel.findOneAndUpdate(
      { bidCode: winningBidCode },
      { $set: { status: "ACCEPTED" } },
      { new: true }
    );
  },
};
