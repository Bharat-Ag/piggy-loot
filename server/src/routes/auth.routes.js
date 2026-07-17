import express from "express";
import {
  registerUser,
  loginUser,
  resetPassword,
  streamAuthEvents,
  logoutOtherDevices,
} from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/reset-password", resetPassword);

router.get("/events", protect, streamAuthEvents);
router.post("/logout-other-devices", protect, logoutOtherDevices);

export default router;
