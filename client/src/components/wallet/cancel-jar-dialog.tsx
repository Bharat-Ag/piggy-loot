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
import { cancelJar } from "@/services/wallet.service";
import { getApiErrorMessage } from "@/services/api";
import type { Jar } from "@/types/wallet";

export function CancelJarDialog({ jar }: { jar: Jar }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onConfirm = async () => {
    setIsSubmitting(true);
    try {
      await cancelJar(jar.id);
      toast.success(
        `"${jar.name}" cancelled - ₹${jar.balance.toLocaleString("en-IN")} moved back to your wallet`
      );
      router.push("/");
      router.refresh();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not cancel this jar"));
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm">Cancel jar</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel &quot;{jar.name}&quot;?</DialogTitle>
          <DialogDescription>
            This deletes the jar, whether or not you&apos;ve hit the target. Its balance -
            {" "}
            ₹{jar.balance.toLocaleString("en-IN")} - goes back into your wallet, not lost, so you
            can put it toward something else.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={onConfirm} disabled={isSubmitting} variant="destructive" className="w-full">
            {isSubmitting ? "Cancelling..." : "Cancel jar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
