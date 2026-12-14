import { Router } from "express";
import { optionalAuth, requireAuth } from "../../shared/authMiddleware.js";
import { validate } from "../../shared/validate.js";
import { authController } from "./auth.controller.js";
import { loginSchema, registerSchema } from "./auth.schema.js";

const router = Router();

router.get("/demo-accounts", authController.demoAccounts);
router.post("/register", validate(registerSchema), authController.register);
router.post("/login", validate(loginSchema), authController.login);
router.post("/logout", optionalAuth, authController.logout);
router.get("/me", requireAuth, authController.me);

export default router;
