"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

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
import { createJar } from "@/services/wallet.service";
import { getApiErrorMessage } from "@/services/api";
import type { Jar } from "@/types/wallet";

const todayIsoDate = () => new Date().toISOString().slice(0, 10);

const createJarSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  targetAmount: z.coerce.number().positive("Target amount must be greater than 0"),
  targetDate: z
    .string()
    .min(1, "Target date is required")
    .refine((value) => value > todayIsoDate(), "Target date must be in the future"),
});

// `targetAmount` goes through `z.coerce.number()`, so the raw form input type
// (a string from the number input, before coercion) and the parsed output
// type (a number) differ - react-hook-form needs both.
type CreateJarFormInput = z.input<typeof createJarSchema>;
type CreateJarValues = z.output<typeof createJarSchema>;

export function CreateJarDialog({ onCreated }: { onCreated: (jar: Jar) => void }) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateJarFormInput, unknown, CreateJarValues>({
    resolver: zodResolver(createJarSchema),
  });

  const onSubmit = async (values: CreateJarValues) => {
    setIsSubmitting(true);
    try {
      const jar = await createJar(values);
      toast.success(`"${jar.name}" jar created`);
      onCreated(jar);
      setOpen(false);
      reset();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not create jar"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <button className="flex h-full min-h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground">
            <span className="text-2xl">+</span>
            <span className="text-sm font-medium">New jar</span>
          </button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a new jar</DialogTitle>
          <DialogDescription>Set a savings goal - a name, a target, and a date.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="jar-name">Name</Label>
            <Input id="jar-name" placeholder="Goa Trip" {...register("name")} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="jar-target">Target amount (INR)</Label>
            <Input
              id="jar-target"
              type="number"
              min="1"
              placeholder="50000"
              {...register("targetAmount")}
            />
            {errors.targetAmount && (
              <p className="text-sm text-destructive">{errors.targetAmount.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="jar-date">Target date</Label>
            <Input id="jar-date" type="date" min={todayIsoDate()} {...register("targetDate")} />
            {errors.targetDate && (
              <p className="text-sm text-destructive">{errors.targetDate.message}</p>
            )}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Creating..." : "Create jar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
