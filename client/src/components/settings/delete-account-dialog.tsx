"use client";

import { useState } from "react";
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

/**
 * Deliberately not wired to a real backend action yet - deleting an account
 * needs to cascade to jars/wallet/notifications and invalidate the session,
 * which is a separate, deserving-its-own-review piece of work. This dialog
 * exists so the Settings page isn't missing the row entirely.
 */
export function DeleteAccountDialog() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="destructive" size="sm">Delete account</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete your account?</DialogTitle>
          <DialogDescription>
            This would permanently remove your profile, wallet, and every jar - there&apos;s no
            undoing it.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="destructive"
            className="w-full"
            onClick={() => {
              toast("Account deletion isn't available yet");
              setOpen(false);
            }}
          >
            Delete account
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
