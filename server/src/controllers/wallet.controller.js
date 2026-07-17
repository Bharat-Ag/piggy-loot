import crypto from "node:crypto";
import mongoose from "mongoose";
import Wallet, { GlobalWallet } from "../models/wallet.model.js";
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
  createdAt: wallet.createdAt,
  isTargetMet: wallet.isTargetMet(),
  isOverdue: wallet.isOverdue(),
});

const toPublicGlobalWallet = (wallet) => ({
  balance: wallet.balance,
  currency: wallet.currency,
});

/** Looks up the user's global wallet, creating one on first use. */
async function getOrCreateGlobalWallet(userId, session) {
  const existing = await GlobalWallet.findOne({ user: userId }).session(session ?? null);
  if (existing) return existing;

  const [created] = await GlobalWallet.create([{ user: userId }], { session });
  return created;
}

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
    // `type` disambiguates this from a global-wallet order below - without
    // it, a signature valid for a global-wallet top-up could be replayed
    // here (both are HMAC'd with the same secret).
    notes: { type: "jar", walletId: wallet._id.toString(), userId: req.user._id.toString() },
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
  if (order.notes?.type !== "jar" || order.notes?.walletId !== wallet._id.toString()) {
    throw new AppError("This payment does not belong to this wallet", 400);
  }

  const amountPaid = order.amount / 100;

  // The payment already went through for `amountPaid` in full, so if it's
  // more than this jar needs, the excess isn't lost - it lands in the
  // global wallet instead of overshooting the jar's target.
  const session = await mongoose.startSession();
  let updatedWallet;
  let excessCredited = 0;

  try {
    await session.withTransaction(async () => {
      updatedWallet = await Wallet.findById(wallet._id).session(session);
      if (!updatedWallet) {
        throw new AppError("Wallet not found", 404);
      }
      if (updatedWallet.razorpayPaymentIds.includes(razorpay_payment_id)) {
        throw new AppError("This payment has already been credited", 409);
      }

      const remainingToTarget = Math.max(0, updatedWallet.targetAmount - updatedWallet.balance);
      const creditToJar = Math.min(amountPaid, remainingToTarget);
      excessCredited = amountPaid - creditToJar;

      updatedWallet.balance += creditToJar;
      updatedWallet.razorpayPaymentIds.push(razorpay_payment_id);
      syncStatus(updatedWallet);
      await updatedWallet.save({ session });

      if (excessCredited > 0) {
        const globalWallet = await getOrCreateGlobalWallet(req.user._id, session);
        globalWallet.balance += excessCredited;
        await globalWallet.save({ session });
      }
    });
  } finally {
    await session.endSession();
  }

  res.status(200).json({
    success: true,
    message:
      excessCredited > 0
        ? `Payment verified. ₹${excessCredited} over the target was credited to your wallet instead.`
        : "Payment verified and wallet credited successfully",
    wallet: toPublicWallet(updatedWallet),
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

/**
 * POST /api/wallet/:id/cancel
 * Deletes a jar regardless of whether the target's been met, but - unlike
 * `withdrawWallet` - returns whatever balance it had back to the global
 * wallet instead of losing it. Use this to abandon a goal early without
 * losing what you'd already saved toward it.
 */
const cancelWallet = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  let globalWallet;
  let cancelledJar;

  try {
    await session.withTransaction(async () => {
      const jar = await Wallet.findOne({ _id: req.params.id, user: req.user._id }).session(
        session
      );
      if (!jar) {
        throw new AppError("Wallet not found", 404);
      }

      globalWallet = await getOrCreateGlobalWallet(req.user._id, session);
      cancelledJar = toPublicWallet(jar);

      globalWallet.balance += jar.balance;
      await globalWallet.save({ session });
      await jar.deleteOne({ session });
    });
  } finally {
    await session.endSession();
  }

  res.status(200).json({
    success: true,
    message: "Jar cancelled - its balance was returned to your wallet",
    globalWallet: toPublicGlobalWallet(globalWallet),
    wallet: cancelledJar,
  });
});

/**
 * GET /api/wallet/global
 */
const getGlobalWallet = asyncHandler(async (req, res) => {
  const wallet = await getOrCreateGlobalWallet(req.user._id);

  res.status(200).json({
    success: true,
    message: "Global wallet fetched successfully",
    wallet: toPublicGlobalWallet(wallet),
  });
});

/**
 * POST /api/wallet/global/create-order
 * Same Razorpay flow as a jar's create-order, but tops up the global wallet
 * instead of a specific jar.
 */
const createGlobalWalletOrder = asyncHandler(async (req, res) => {
  const wallet = await getOrCreateGlobalWallet(req.user._id);

  const { amount } = req.body;
  if (!amount || amount <= 0) {
    throw new AppError("Amount must be a positive number", 400);
  }

  const order = await razorpay.orders.create({
    amount: Math.round(amount * 100),
    currency: wallet.currency,
    receipt: `global_${req.user._id}`,
    // `type` disambiguates this from a jar order - without it, a signature
    // valid for a jar top-up could be replayed here (both are HMAC'd with
    // the same secret).
    notes: { type: "global-wallet", userId: req.user._id.toString() },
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
 * POST /api/wallet/global/verify-payment
 */
const verifyGlobalWalletPayment = asyncHandler(async (req, res) => {
  const wallet = await getOrCreateGlobalWallet(req.user._id);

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

  const order = await razorpay.orders.fetch(razorpay_order_id);
  if (order.notes?.type !== "global-wallet" || order.notes?.userId !== req.user._id.toString()) {
    throw new AppError("This payment does not belong to your wallet", 400);
  }

  wallet.balance += order.amount / 100;
  wallet.razorpayPaymentIds.push(razorpay_payment_id);
  await wallet.save();

  res.status(200).json({
    success: true,
    message: "Payment verified and wallet credited successfully",
    wallet: toPublicGlobalWallet(wallet),
  });
});

/**
 * POST /api/wallet/:id/transfer-from-global
 * Moves money from the global wallet into one of the user's jars - purely
 * internal, no payment gateway, so it's wrapped in a real transaction
 * instead of the payment-verification flow above.
 */
const transferToJar = asyncHandler(async (req, res) => {
  const { amount } = req.body;
  if (!amount || amount <= 0) {
    throw new AppError("Amount must be a positive number", 400);
  }

  const session = await mongoose.startSession();
  let globalWallet;
  let jar;
  let transferredAmount = 0;

  try {
    await session.withTransaction(async () => {
      jar = await Wallet.findOne({ _id: req.params.id, user: req.user._id }).session(session);
      if (!jar) {
        throw new AppError("Wallet not found", 404);
      }

      // Cap at what the jar actually still needs - don't pull more out of
      // the global wallet than the target requires.
      const remainingToTarget = Math.max(0, jar.targetAmount - jar.balance);
      if (remainingToTarget <= 0) {
        throw new AppError("This jar has already reached its target amount", 400);
      }
      transferredAmount = Math.min(amount, remainingToTarget);

      globalWallet = await GlobalWallet.findOne({ user: req.user._id }).session(session);
      if (!globalWallet) {
        throw new AppError("Global wallet not found", 404);
      }
      if (globalWallet.balance < transferredAmount) {
        throw new AppError("Insufficient balance in global wallet", 400);
      }

      globalWallet.balance -= transferredAmount;
      jar.balance += transferredAmount;
      syncStatus(jar);

      await globalWallet.save({ session });
      await jar.save({ session });
    });
  } finally {
    await session.endSession();
  }

  res.status(200).json({
    success: true,
    message:
      transferredAmount < amount
        ? `Only ₹${transferredAmount} was needed to reach the target - that's what was transferred.`
        : "Transfer successful",
    globalWallet: toPublicGlobalWallet(globalWallet),
    wallet: toPublicWallet(jar),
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
  cancelWallet,
  getGlobalWallet,
  createGlobalWalletOrder,
  verifyGlobalWalletPayment,
  transferToJar,
};
