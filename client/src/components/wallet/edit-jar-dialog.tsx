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
import { updateJar } from "@/services/wallet.service";
import { getApiErrorMessage } from "@/services/api";
import type { Jar } from "@/types/wallet";

const todayIsoDate = () => new Date().toISOString().slice(0, 10);

const editJarSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  targetAmount: z.coerce.number().positive("Target amount must be greater than 0"),
  targetDate: z.string().min(1, "Target date is required"),
});

type EditJarFormInput = z.input<typeof editJarSchema>;
type EditJarValues = z.output<typeof editJarSchema>;

export function EditJarDialog({ jar, onUpdated }: { jar: Jar; onUpdated: (jar: Jar) => void }) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EditJarFormInput, unknown, EditJarValues>({
    resolver: zodResolver(editJarSchema),
    defaultValues: {
      name: jar.name,
      targetAmount: jar.targetAmount,
      targetDate: jar.targetDate.slice(0, 10),
    },
  });

  const onSubmit = async (values: EditJarValues) => {
    setIsSubmitting(true);
    try {
      const updated = await updateJar(jar.id, values);
      toast.success("Jar updated");
      onUpdated(updated);
      setOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not update jar"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm">Edit</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit &quot;{jar.name}&quot;</DialogTitle>
          <DialogDescription>
            Missed the target date? Push it out here instead of starting over.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="edit-jar-name">Name</Label>
            <Input id="edit-jar-name" {...register("name")} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-jar-target">Target amount (INR)</Label>
            <Input id="edit-jar-target" type="number" min="1" {...register("targetAmount")} />
            {errors.targetAmount && (
              <p className="text-sm text-destructive">{errors.targetAmount.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-jar-date">Target date</Label>
            <Input
              id="edit-jar-date"
              type="date"
              min={todayIsoDate()}
              {...register("targetDate")}
            />
            {errors.targetDate && (
              <p className="text-sm text-destructive">{errors.targetDate.message}</p>
            )}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
