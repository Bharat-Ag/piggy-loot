import express from "express";
import {
  createWallet,
  getWallets,
  getWallet,
  updateWallet,
  createOrder,
  verifyPayment,
  withdrawWallet,
} from "../controllers/wallet.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect);

router.route("/").get(getWallets).post(createWallet);
router.route("/:id").get(getWallet).patch(updateWallet).delete(withdrawWallet);
router.post("/:id/create-order", createOrder);
router.post("/:id/verify-payment", verifyPayment);

export default router;
