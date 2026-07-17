"use client";

import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useHideAmounts } from "@/hooks/use-hide-amounts";
import { formatAmount } from "@/lib/format";
import type { Jar } from "@/types/wallet";

function daysUntilTarget(targetDate: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const target = new Date(targetDate);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
}

function dueSoonLabel(jar: Jar) {
  const daysLeft = daysUntilTarget(jar.targetDate);
  if (jar.isTargetMet || daysLeft < 0 || daysLeft > 2) return null;
  if (daysLeft === 0) return "Due today";
  if (daysLeft === 1) return "Due tomorrow";
  return "Due in 2 days";
}

function isDueSoon(jar: Jar) {
  const millisecondsLeft = new Date(jar.targetDate).getTime() - Date.now();
  return !jar.isTargetMet && millisecondsLeft > 0 && millisecondsLeft <= 2 * 24 * 60 * 60 * 1000;
}

const AVATAR_COLORS = [
  "bg-rose-100 text-rose-700",
  "bg-blue-100 text-blue-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-violet-100 text-violet-700",
];

function avatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash + name.charCodeAt(i)) % AVATAR_COLORS.length;
  }
  return AVATAR_COLORS[hash];
}

function JarAvatar({ name }: { name: string }) {
  return (
    <div
      className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${avatarColor(name)}`}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </div>
  );
}

function StatusBadge({ jar }: { jar: Jar }) {
  if (jar.status === "COMPLETED") {
    return <Badge className="bg-emerald-600 text-white">Goal reached</Badge>;
  }
  if (jar.isOverdue) {
    return <Badge variant="destructive">Overdue</Badge>;
  }
  const label = dueSoonLabel(jar);
  if (label && isDueSoon(jar)) {
    return <Badge className="bg-amber-500 text-white">{label}</Badge>;
  }
  return <Badge variant="secondary">On track</Badge>;
}

export function JarCard({ jar }: { jar: Jar }) {
  const { hideAmounts } = useHideAmounts();
  const progress = Math.min(100, Math.round((jar.balance / jar.targetAmount) * 100));

  return (
    <Link href={`/jars/${jar.id}`}>
      <Card className="h-full transition-colors hover:border-foreground/40">
        <CardHeader className="flex-row items-start justify-between">
          <div className="flex items-center gap-3">
            <JarAvatar name={jar.name} />
            <CardTitle className="text-base">{jar.name}</CardTitle>
          </div>
          <StatusBadge jar={jar} />
        </CardHeader>
        <CardContent className="space-y-3">
          <Progress value={progress} />
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-medium tabular-nums">
              {formatAmount(jar.balance, hideAmounts)}
            </span>
            <span className="text-muted-foreground">
              of {formatAmount(jar.targetAmount, hideAmounts)}
            </span>
          </div>
          <div className="grid grid-cols-2">
            <p className="text-xs text-muted-foreground">
              Target {new Date(jar.targetDate).toLocaleDateString("en-IN")}
            </p>
            <p className="text-xs text-muted-foreground text-end">
              Created on {new Date(jar.createdAt).toLocaleDateString("en-IN")}
            </p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
