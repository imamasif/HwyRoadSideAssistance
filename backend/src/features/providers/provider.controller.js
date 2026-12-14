import { providerUseCase } from "./provider.usecase.js";

export const providerController = {
  async nearby(req, res, next) {
    try {
      const data = await providerUseCase.findNearby(req.query);
      res.json({ success: true, ...data });
    } catch (err) {
      next(err);
    }
  },

  async listAll(_req, res, next) {
    try {
      const providers = await providerUseCase.listAll();
      res.json({ success: true, providers });
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      const provider = await providerUseCase.registerProvider(req.body);
      res.status(201).json({ success: true, provider });
    } catch (err) {
      next(err);
    }
  },

  async updateLiveGps(req, res, next) {
    try {
      const provider = await providerUseCase.updateLiveGps(req.params.providerCode, req.body);
      res.json({ success: true, provider });
    } catch (err) {
      next(err);
    }
  },
};
