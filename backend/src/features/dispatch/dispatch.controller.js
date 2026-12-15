import { dispatchUseCase } from "./dispatch.usecase.js";

export const dispatchController = {
  async towFeed(req, res, next) {
    try {
      const result = await dispatchUseCase.getTowCompanyLiveFeed(
        req.params.providerCode,
        req.validated.query
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async listAlerts(req, res, next) {
    try {
      const result = await dispatchUseCase.listAlerts(req.validated.query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async markRead(req, res, next) {
    try {
      const result = await dispatchUseCase.markAlertRead(req.params.alertCode);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
};
