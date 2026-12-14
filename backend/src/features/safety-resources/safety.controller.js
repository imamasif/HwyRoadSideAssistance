import { safetyUseCase } from "./safety.usecase.js";

export const safetyController = {
  async nearby(req, res, next) {
    try {
      const result = await safetyUseCase.searchNearby(req.validated.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      const result = await safetyUseCase.createResource(req.validated.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
};
