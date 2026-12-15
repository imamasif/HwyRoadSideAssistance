import { sosUseCase } from "./sos.usecase.js";

export const sosController = {
  async create(req, res, next) {
    try {
      const result = await sosUseCase.createSos(req.validated.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async list(req, res, next) {
    try {
      const result = await sosUseCase.listSos(req.validated.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async detail(req, res, next) {
    try {
      const result = await sosUseCase.getByCode(req.params.sosCode);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async tracking(req, res, next) {
    try {
      const result = await sosUseCase.getTracking(req.params.sosCode);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async updateTrackingLocation(req, res, next) {
    try {
      const result = await sosUseCase.updateTrackingLocation(req.params.sosCode, req.validated.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async stepTracking(req, res, next) {
    try {
      const result = await sosUseCase.advanceTrackingStep(req.params.sosCode, req.validated.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async driverAcknowledge(req, res, next) {
    try {
      const result = await sosUseCase.acknowledgeDispatch(req.params.sosCode);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
};
