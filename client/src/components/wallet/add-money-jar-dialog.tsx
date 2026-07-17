"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  createJarOrder,
  verifyJarPayment,
  transferFromGlobal,
} from "@/services/wallet.service";
import { getApiErrorMessage } from "@/services/api";
import { openRazorpayCheckout } from "@/lib/razorpay";
import type { Jar, GlobalWallet } from "@/types/wallet";

type FundingSource = "razorpay" | "global";

export function AddMoneyJarDialog({
  jar,
  globalWallet,
  onJarUpdated,
  onGlobalWalletUpdated,
}: {
  jar: Jar;
  globalWallet: GlobalWallet | null;
  onJarUpdated: (jar: Jar) => void;
  onGlobalWalletUpdated: (wallet: GlobalWallet) => void;
}) {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [source, setSource] = useState<FundingSource>("razorpay");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async () => {
    const parsedAmount = Number(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      toast.error("Enter an amount greater than 0");
      return;
    }
    if (source === "global" && (!globalWallet || globalWallet.balance < parsedAmount)) {
      toast.error("Not enough balance in your wallet");
      return;
    }

    setIsSubmitting(true);
    try {
      if (source === "global") {
        // The backend caps the transfer at whatever the jar still needs to
        // reach its target - it may move less than `parsedAmount` if this
        // jar was already close, so the message it returns is authoritative.
        const result = await transferFromGlobal(jar.id, parsedAmount);
        onGlobalWalletUpdated(result.globalWallet);
        onJarUpdated(result.wallet);
        toast.success(result.message);
      } else {
        const order = await createJarOrder(jar.id, parsedAmount);
        const payment = await openRazorpayCheckout({
          order,
          name: "Piggy Loot",
          description: `Add money to ${jar.name}`,
          prefill: {
            name: session?.user?.name ?? undefined,
            email: session?.user?.email ?? undefined,
          },
        });
        // Same idea: if the payment overshoots the target, the excess is
        // credited to the global wallet instead, so trust the backend's
        // message rather than assuming the full amount landed in the jar.
        const result = await verifyJarPayment(jar.id, payment);
        onJarUpdated(result.wallet);
        toast.success(result.message);
      }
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
          <DialogTitle>Add money to &quot;{jar.name}&quot;</DialogTitle>
          <DialogDescription>Pay directly, or move money from your wallet.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="jar-amount">Amount (INR)</Label>
            <Input
              id="jar-amount"
              type="number"
              min="1"
              placeholder="500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <RadioGroup value={source} onValueChange={(value) => setSource(value as FundingSource)}>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="razorpay" id="source-razorpay" />
              <Label htmlFor="source-razorpay" className="font-normal">
                Pay with Razorpay
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="global" id="source-global" />
              <Label htmlFor="source-global" className="font-normal">
                From your wallet
                {globalWallet && (
                  <span className="text-muted-foreground">
                    {" "}
                    (₹{globalWallet.balance.toLocaleString("en-IN")} available)
                  </span>
                )}
              </Label>
            </div>
          </RadioGroup>
        </div>
        <DialogFooter>
          <Button onClick={onSubmit} disabled={isSubmitting} className="w-full">
            {isSubmitting ? "Processing..." : "Add money"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
