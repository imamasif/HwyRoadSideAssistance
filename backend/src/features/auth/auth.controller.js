import { authUseCase } from "./auth.usecase.js";

export const authController = {
  async register(req, res, next) {
    try {
      const data = await authUseCase.register(req.body);
      res.status(201).json({ success: true, ...data });
    } catch (err) {
      next(err);
    }
  },

  async login(req, res, next) {
    try {
      const data = await authUseCase.login(req.body);
      res.json({ success: true, ...data });
    } catch (err) {
      next(err);
    }
  },

  async logout(req, res, next) {
    try {
      const data = await authUseCase.logout(req.token);
      res.json({ success: true, ...data });
    } catch (err) {
      next(err);
    }
  },

  async me(req, res) {
    res.json({ success: true, user: req.user });
  },

  async demoAccounts(_req, res, next) {
    try {
      const accounts = await authUseCase.getDemoAccounts();
      res.json({ success: true, accounts });
    } catch (err) {
      next(err);
    }
  },
};
