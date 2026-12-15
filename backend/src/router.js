import { Router } from "express";
import { getDatabaseStatus } from "./config/database.js";
import authRoutes from "./features/auth/auth.routes.js";
import biddingRoutes from "./features/bidding/bid.routes.js";
import dispatchRoutes from "./features/dispatch/dispatch.routes.js";
import paymentRoutes from "./features/payments/payment.routes.js";
import providerRoutes from "./features/providers/provider.routes.js";
import reviewRoutes from "./features/reviews/review.routes.js";
import safetyRoutes from "./features/safety-resources/safety.routes.js";
import sosRoutes from "./features/sos/sos.routes.js";
import { errorHandler } from "./shared/errors.js";

/**
 * Mountable Express router for HwyRoadSideAssistance API.
 * Can run standalone at `/api` OR mounted on another Express host at `/api/hwy-help`.
 */
export function createHwyHelpRouter() {
  const router = Router();

  router.get("/health", (_req, res) => {
    res.json({
      success: true,
      service: "HwyRoadSideAssistance API",
      version: "1.0.0",
      database: getDatabaseStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  router.use("/auth", authRoutes);
  router.use("/providers", providerRoutes);
  router.use("/safety", safetyRoutes);
  router.use("/sos", sosRoutes);
  router.use("/bids", biddingRoutes);
  router.use("/dispatch", dispatchRoutes);
  router.use("/payments", paymentRoutes);
  router.use("/reviews", reviewRoutes);

  router.use(errorHandler);
  return router;
}
