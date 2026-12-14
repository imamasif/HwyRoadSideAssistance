import { Router } from "express";
import { validate } from "../../shared/validate.js";
import { reviewController } from "./review.controller.js";
import { createReviewSchema, listReviewsQuerySchema } from "./review.schema.js";

const router = Router();

router.get("/", validate(listReviewsQuerySchema, "query"), reviewController.list);
router.post("/", validate(createReviewSchema, "body"), reviewController.create);

export default router;
