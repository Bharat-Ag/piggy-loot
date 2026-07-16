export interface Jar {
  id: string;
  name: string;
  targetAmount: number;
  targetDate: string;
  balance: number;
  currency: string;
  status: "ACTIVE" | "COMPLETED";
  isTargetMet: boolean;
  isOverdue: boolean;
  createdAt: string,
}

export interface GlobalWallet {
  balance: number;
  currency: string;
}

export interface RazorpayOrder {
  orderId: string;
  /** Smallest currency unit (paise, not rupees) - what Razorpay Checkout expects. */
  amount: number;
  currency: string;
  keyId: string;
}

export interface RazorpayPaymentResult {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}
