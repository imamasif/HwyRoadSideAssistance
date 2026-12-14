import { Router } from "express";
import { validate } from "../../shared/validate.js";
import { paymentController } from "./payment.controller.js";
import { checkoutPaymentSchema } from "./payment.schema.js";

const router = Router();

router.post("/checkout", validate(checkoutPaymentSchema, "body"), paymentController.checkout);
router.get("/sos/:sosCode", paymentController.getBySos);

export default router;
