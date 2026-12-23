import { Router } from "express";
import * as authController from "../controllers/auth-controller";
import { authenticate } from "../middlewares/auth-middlewares";

const router = Router();

// Auth & User Profile
router.post("/auth/register", authController.register);
router.post("/auth/login", authController.login);
router.get("/auth/me", authenticate, authController.getMe);
router.patch("/auth/me", authenticate, authController.updateMe);

export default router;