import { Router } from "express";
import { validate } from "../../shared/validate.js";
import { providerController } from "./provider.controller.js";
import { createProviderSchema, nearbyProvidersQuerySchema, updateLiveGpsSchema } from "./provider.schema.js";

const router = Router();

router.get("/nearby", validate(nearbyProvidersQuerySchema, "query"), providerController.nearby);
router.get("/", providerController.listAll);
router.post("/", validate(createProviderSchema), providerController.create);
router.patch("/:providerCode/location", validate(updateLiveGpsSchema), providerController.updateLiveGps);
router.patch("/:providerCode/live-gps", validate(updateLiveGpsSchema), providerController.updateLiveGps);

export default router;
