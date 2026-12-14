import { paymentUseCase } from "./payment.usecase.js";

export const paymentController = {
  async checkout(req, res, next) {
    try {
      const result = await paymentUseCase.checkout(req.validated.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getBySos(req, res, next) {
    try {
      const result = await paymentUseCase.getBySos(req.params.sosCode);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
};
