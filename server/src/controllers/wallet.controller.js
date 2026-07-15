import crypto from "node:crypto";
import Wallet from "../models/wallet.model.js";
import razorpay from "../config/razorpay.js";
import asyncHandler from "../utils/asyncHandler.js";
import AppError from "../utils/AppError.js";

const toPublicWallet = (wallet) => ({
  id: wallet._id,
  name: wallet.name,
  targetAmount: wallet.targetAmount,
  targetDate: wallet.targetDate,
  balance: wallet.balance,
  currency: wallet.currency,
  status: wallet.status,
  isTargetMet: wallet.isTargetMet(),
  isOverdue: wallet.isOverdue(),
});

/**
 * Fetches a wallet by id, scoped to the requesting user. 404s (not 403) if
 * it belongs to someone else, so we don't confirm which ids exist.
 */
async function findOwnedWallet(id, userId) {
  const wallet = await Wallet.findOne({ _id: id, user: userId });
  if (!wallet) {
    throw new AppError("Wallet not found", 404);
  }
  return wallet;
}

/** Keeps `status` consistent with `balance` vs `targetAmount` after any write. */
function syncStatus(wallet) {
  wallet.status = wallet.isTargetMet() ? "COMPLETED" : "ACTIVE";
}

/**
 * POST /api/wallet
 * Creates a new savings-goal wallet (e.g. "Wedding", "Goa trip").
 */
const createWallet = asyncHandler(async (req, res) => {
  const { name, targetAmount, targetDate } = req.body;

  if (!name || !targetAmount || !targetDate) {
    throw new AppError("Name, target amount and target date are all required", 400);
  }

  const wallet = await Wallet.create({ user: req.user._id, name, targetAmount, targetDate });

  res.status(201).json({
    success: true,
    message: "Wallet created successfully",
    wallet: toPublicWallet(wallet),
  });
});

/**
 * GET /api/wallet
 * Lists all of the requesting user's wallets.
 */
const getWallets = asyncHandler(async (req, res) => {
  const wallets = await Wallet.find({ user: req.user._id }).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    message: "Wallets fetched successfully",
    wallets: wallets.map(toPublicWallet),
  });
});

/**
 * GET /api/wallet/:id
 */
const getWallet = asyncHandler(async (req, res) => {
  const wallet = await findOwnedWallet(req.params.id, req.user._id);

  res.status(200).json({
    success: true,
    message: "Wallet fetched successfully",
    wallet: toPublicWallet(wallet),
  });
});

/**
 * PATCH /api/wallet/:id
 * Updates a wallet's name/target amount/target date - e.g. pushing the
 * target date out after missing it.
 */
const updateWallet = asyncHandler(async (req, res) => {
  const wallet = await findOwnedWallet(req.params.id, req.user._id);

  const { name, targetAmount, targetDate } = req.body;
  if (name) wallet.name = name;
  if (targetAmount) wallet.targetAmount = targetAmount;
  if (targetDate) wallet.targetDate = targetDate;

  syncStatus(wallet);
  await wallet.save();

  res.status(200).json({
    success: true,
    message: "Wallet updated successfully",
    wallet: toPublicWallet(wallet),
  });
});

/**
 * POST /api/wallet/:id/create-order
 * Starts a Razorpay Checkout payment to add money to this wallet. This only
 * opens an order with Razorpay - the wallet isn't credited until
 * `verifyPayment` confirms the payment actually went through.
 */
const createOrder = asyncHandler(async (req, res) => {
  const wallet = await findOwnedWallet(req.params.id, req.user._id);

  const { amount } = req.body;
  if (!amount || amount <= 0) {
    throw new AppError("Amount must be a positive number", 400);
  }

  const order = await razorpay.orders.create({
    // Razorpay wants the smallest currency unit - paise,
    amount: Math.round(amount * 100),
    currency: wallet.currency,
    receipt: `wallet_${wallet._id}`,
    notes: { walletId: wallet._id.toString(), userId: req.user._id.toString() },
  });

  res.status(201).json({
    success: true,
    message: "Order created successfully",
    order: {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    },
  });
});

/**
 * POST /api/wallet/:id/verify-payment
 * Razorpay Checkout hands the client a payment id + signature after a
 * successful payment - this is the one place that trusts them, by
 * recomputing the signature ourselves from the secret key. A client can't
 * forge a valid signature just by claiming success.
 */
const verifyPayment = asyncHandler(async (req, res) => {
  const wallet = await findOwnedWallet(req.params.id, req.user._id);

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new AppError("Missing payment verification details", 400);
  }

  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  const isValidSignature =
    typeof razorpay_signature === "string" &&
    expectedSignature.length === razorpay_signature.length &&
    crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(razorpay_signature));

  if (!isValidSignature) {
    throw new AppError("Payment verification failed", 400);
  }

  if (wallet.razorpayPaymentIds.includes(razorpay_payment_id)) {
    throw new AppError("This payment has already been credited", 409);
  }

  // Trust Razorpay's own record of the order - not whatever the client
  // says it paid - and confirm the order was created for *this* wallet, so
  // a signature valid for someone else's order can't be replayed here.
  const order = await razorpay.orders.fetch(razorpay_order_id);
  if (order.notes?.walletId !== wallet._id.toString()) {
    throw new AppError("This payment does not belong to this wallet", 400);
  }

  wallet.balance += order.amount / 100;
  wallet.razorpayPaymentIds.push(razorpay_payment_id);
  syncStatus(wallet);
  await wallet.save();

  res.status(200).json({
    success: true,
    message: "Payment verified and wallet credited successfully",
    wallet: toPublicWallet(wallet),
  });
});

/**
 * DELETE /api/wallet/:id
 * Withdrawing IS deleting: only allowed once the target's been saved up -
 * like breaking open a piggy bank, the wallet is gone once you take the
 * money out. Not a way to cancel an in-progress goal.
 */
const withdrawWallet = asyncHandler(async (req, res) => {
  const wallet = await findOwnedWallet(req.params.id, req.user._id);

  if (!wallet.isTargetMet()) {
    throw new AppError(
      "Target amount not reached yet - keep saving or extend the target date",
      400
    );
  }

  const withdrawn = toPublicWallet(wallet);
  await wallet.deleteOne();

  res.status(200).json({
    success: true,
    message: "Withdrawal successful",
    wallet: withdrawn,
  });
});

export {
  createWallet,
  getWallets,
  getWallet,
  updateWallet,
  createOrder,
  verifyPayment,
  withdrawWallet,
};
