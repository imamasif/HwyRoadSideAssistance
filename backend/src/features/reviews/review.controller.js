import { reviewUseCase } from "./review.usecase.js";

export const reviewController = {
  async list(req, res, next) {
    try {
      const result = await reviewUseCase.list(req.validated.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      const result = await reviewUseCase.create(req.validated.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
};
