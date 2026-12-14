import { Router } from "express";
import { validate } from "../../shared/validate.js";
import { safetyController } from "./safety.controller.js";
import { createSafetyResourceSchema, nearbySafetyQuerySchema } from "./safety.schema.js";

const router = Router();

router.get("/nearby", validate(nearbySafetyQuerySchema, "query"), safetyController.nearby);
router.post("/", validate(createSafetyResourceSchema, "body"), safetyController.create);

export default router;
