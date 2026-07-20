"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
import { updateCurrentUser } from "@/services/user.service";
import { logoutOtherDevices } from "@/services/auth.service";
import { getApiErrorMessage } from "@/services/api";

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

type Step = "form" | "logout-other-devices";

export function ChangePasswordDialog() {
  const { update } = useSession();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("form");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordValues>({ resolver: zodResolver(changePasswordSchema) });

  const closeAndReset = () => {
    setOpen(false);
    setStep("form");
    reset();
  };

  const onSubmit = async (values: ChangePasswordValues) => {
    setIsSubmitting(true);
    try {
      const { token } = await updateCurrentUser({
        currentPassword: values.currentPassword,
        password: values.password,
      });

      // Changing the password invalidates every token issued before now -
      // including the one this device is currently using. The backend hands
      // back a fresh one; push it into the NextAuth session here (fires the
      // `jwt` callback with `trigger: "update"` - see auth.ts) or this
      // device would sign itself out on its very next request.
      if (token) {
        await update({ accessToken: token });
      }

      toast.success("Password changed");
      // Other devices are already invalidated regardless (that's not
      // optional) - this is just asking whether to proactively push a
      // real-time sign-out to them now, or let them find out lazily.
      setStep("logout-other-devices");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not change your password"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const onLogoutOtherDevices = async () => {
    try {
      await logoutOtherDevices();
      toast.success("Other devices are being signed out");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not sign out other devices"));
    } finally {
      closeAndReset();
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setStep("form");
          reset();
        }
      }}
    >
      <DialogTrigger render={<Button variant="link" size="sm">Change</Button>} />
      <DialogContent>
        {step === "form" ? (
          <>
            <DialogHeader>
              <DialogTitle>Change password</DialogTitle>
              <DialogDescription>
                You&apos;ll need your current password to set a new one.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="current-password">Current password</Label>
                <Input id="current-password" type="password" {...register("currentPassword")} />
                {errors.currentPassword && (
                  <p className="text-sm text-destructive">{errors.currentPassword.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-password">New password</Label>
                <Input id="new-password" type="password" {...register("password")} />
                {errors.password && (
                  <p className="text-sm text-destructive">{errors.password.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-new-password">Confirm new password</Label>
                <Input
                  id="confirm-new-password"
                  type="password"
                  {...register("confirmPassword")}
                />
                {errors.confirmPassword && (
                  <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
                )}
              </div>
              <DialogFooter>
                <Button type="submit" disabled={isSubmitting} className="w-full">
                  {isSubmitting ? "Saving..." : "Change password"}
                </Button>
              </DialogFooter>
            </form>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Logout other devices?</DialogTitle>
              <DialogDescription>
                Your password was changed. Any other device or browser you&apos;re signed in on
                will stop working next time it makes a request - you can also sign them out right
                now instead of waiting for that.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="flex-col gap-2 sm:flex-col">
              <Button onClick={onLogoutOtherDevices} className="w-full">
                Logout other devices now
              </Button>
              <Button variant="outline" onClick={closeAndReset} className="w-full">
                Not now
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
