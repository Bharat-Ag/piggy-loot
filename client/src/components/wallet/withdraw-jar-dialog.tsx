"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { withdrawJar } from "@/services/wallet.service";
import { getApiErrorMessage } from "@/services/api";
import type { Jar } from "@/types/wallet";

export function WithdrawJarDialog({ jar }: { jar: Jar }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onConfirm = async () => {
    setIsSubmitting(true);
    try {
      await withdrawJar(jar.id);
      toast.success(`Withdrew ₹${jar.balance.toLocaleString("en-IN")} from "${jar.name}"`);
      router.push("/");
      router.refresh();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not withdraw"));
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="secondary" size="sm">Withdraw</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Withdraw &quot;{jar.name}&quot;?</DialogTitle>
          <DialogDescription>
            This empties the jar and closes it for good - like breaking open a piggy bank. You
            won&apos;t be able to add to it again afterward.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={onConfirm} disabled={isSubmitting} className="w-full">
            {isSubmitting
              ? "Withdrawing..."
              : `Withdraw ₹${jar.balance.toLocaleString("en-IN")}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
