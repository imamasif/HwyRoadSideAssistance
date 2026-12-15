import { Router } from "express";
import { validate } from "../../shared/validate.js";
import { sosController } from "./sos.controller.js";
import {
  createSosSchema,
  listSosQuerySchema,
  stepTrackingSchema,
  updateTrackingLocationSchema,
} from "./sos.schema.js";

const router = Router();

router.get("/", validate(listSosQuerySchema, "query"), sosController.list);
router.post("/", validate(createSosSchema, "body"), sosController.create);
router.get("/:sosCode", sosController.detail);
router.get("/:sosCode/tracking", sosController.tracking);
router.post(
  "/:sosCode/tracking/location",
  validate(updateTrackingLocationSchema, "body"),
  sosController.updateTrackingLocation
);
router.post(
  "/:sosCode/tracking/step",
  validate(stepTrackingSchema, "body"),
  sosController.stepTracking
);
router.post("/:sosCode/driver-acknowledge", sosController.driverAcknowledge);

export default router;
