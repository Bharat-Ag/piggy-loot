import express from "express";
import {
  createWallet,
  getWallets,
  getWallet,
  updateWallet,
  createOrder,
  verifyPayment,
  withdrawWallet,
  cancelWallet,
  getGlobalWallet,
  createGlobalWalletOrder,
  verifyGlobalWalletPayment,
  transferToJar,
} from "../controllers/wallet.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect);

// Must come before `/:id` - otherwise "global" would match as an :id.
router.get("/global", getGlobalWallet);
router.post("/global/create-order", createGlobalWalletOrder);
router.post("/global/verify-payment", verifyGlobalWalletPayment);

router.route("/").get(getWallets).post(createWallet);
router.route("/:id").get(getWallet).patch(updateWallet).delete(withdrawWallet);
router.post("/:id/create-order", createOrder);
router.post("/:id/verify-payment", verifyPayment);
router.post("/:id/transfer-from-global", transferToJar);
router.post("/:id/cancel", cancelWallet);

export default router;
