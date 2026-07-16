import express from "express";
import { getUser, searchUserByPhone, updateUser } from "../controllers/user.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// Every route in this file is about the caller's own account, so guard
// the whole router once instead of repeating `protect` on each route.
router.use(protect);

router.get("/search", searchUserByPhone);
router.get("/me", getUser);
router.put("/me", updateUser);

export default router;
