import { Router } from "express";
import { validate } from "../../shared/validate.js";
import { bidController } from "./bid.controller.js";
import { submitBidSchema } from "./bid.schema.js";

const router = Router();

router.get("/sos/:sosCode", bidController.listBySos);
router.post("/sos/:sosCode/request-offers", bidController.requestOffers);
router.post("/", validate(submitBidSchema, "body"), bidController.submit);
router.post("/:bidCode/commit", bidController.commit);

export default router;
