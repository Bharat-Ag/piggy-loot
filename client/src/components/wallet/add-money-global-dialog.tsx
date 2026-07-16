"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createGlobalWalletOrder, verifyGlobalWalletPayment } from "@/services/wallet.service";
import { getApiErrorMessage } from "@/services/api";
import { openRazorpayCheckout } from "@/lib/razorpay";
import type { GlobalWallet } from "@/types/wallet";

export function AddMoneyGlobalDialog({
  onCredited,
}: {
  onCredited: (wallet: GlobalWallet) => void;
}) {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async () => {
    const parsedAmount = Number(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      toast.error("Enter an amount greater than 0");
      return;
    }

    setIsSubmitting(true);
    try {
      const order = await createGlobalWalletOrder(parsedAmount);
      const payment = await openRazorpayCheckout({
        order,
        name: "Piggy Loot",
        description: "Add money to wallet",
        prefill: { name: session?.user?.name ?? undefined, email: session?.user?.email ?? undefined },
      });
      const wallet = await verifyGlobalWalletPayment(payment);
      toast.success("Money added to your wallet");
      onCredited(wallet);
      setOpen(false);
      setAmount("");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not add money"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm">Add money</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add money to your wallet</DialogTitle>
          <DialogDescription>
            Pay with Razorpay test mode - no real money moves.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="global-amount">Amount (INR)</Label>
          <Input
            id="global-amount"
            type="number"
            min="1"
            placeholder="500"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button onClick={onSubmit} disabled={isSubmitting} className="w-full">
            {isSubmitting ? "Processing..." : "Pay with Razorpay"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
