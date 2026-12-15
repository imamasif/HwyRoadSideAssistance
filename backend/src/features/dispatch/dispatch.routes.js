import { Router } from "express";
import { validate } from "../../shared/validate.js";
import { dispatchController } from "./dispatch.controller.js";
import { listAlertsQuerySchema, towFeedQuerySchema } from "./dispatch.schema.js";

const router = Router();

router.get(
  "/tow-feed/:providerCode",
  validate(towFeedQuerySchema, "query"),
  dispatchController.towFeed
);
router.get("/alerts", validate(listAlertsQuerySchema, "query"), dispatchController.listAlerts);
router.patch("/alerts/:alertCode/read", dispatchController.markRead);

export default router;
