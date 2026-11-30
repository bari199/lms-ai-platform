import { Router } from "express";
import { authenticateToken } from "../../middleware/auth.middleware.js";
import { requireRole } from "../../middleware/role.middleware.js";
import {
  createCheckoutSessionController,
  getCheckoutSessionStatusController,
} from "./payments.controller.js";

const router = Router();

router.post(
  "/checkout-session",
  authenticateToken,
  requireRole("student"),
  createCheckoutSessionController,
);

router.get(
  "/checkout-session/:sessionId/status",
  authenticateToken,
  requireRole("student"),
  getCheckoutSessionStatusController,
);

export default router;
