import { PaymentModel } from "./payment.model.js";

export const paymentRepository = {
  async create(data) {
    return PaymentModel.create(data);
  },

  async findBySosCode(sosCode) {
    return PaymentModel.findOne({ sosCode }).sort({ createdAt: -1 });
  },
};
