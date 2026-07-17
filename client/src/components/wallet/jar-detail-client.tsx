"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AddMoneyJarDialog } from "./add-money-jar-dialog";
import { EditJarDialog } from "./edit-jar-dialog";
import { WithdrawJarDialog } from "./withdraw-jar-dialog";
import { CancelJarDialog } from "./cancel-jar-dialog";
import { getJar, getGlobalWallet } from "@/services/wallet.service";
import { getApiErrorMessage } from "@/services/api";
import { useHideAmounts } from "@/hooks/use-hide-amounts";
import { formatAmount } from "@/lib/format";
import type { Jar, GlobalWallet } from "@/types/wallet";

function StatusBadge({ jar }: { jar: Jar }) {
  if (jar.status === "COMPLETED") {
    return <Badge className="bg-emerald-600 text-white">Goal reached</Badge>;
  }
  if (jar.isOverdue) {
    return <Badge variant="destructive">Overdue</Badge>;
  }
  return <Badge variant="secondary">On track</Badge>;
}

export function JarDetailClient({ jarId }: { jarId: string }) {
  const [jar, setJar] = useState<Jar | null>(null);
  const [globalWallet, setGlobalWallet] = useState<GlobalWallet | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { hideAmounts } = useHideAmounts();

  useEffect(() => {
    Promise.all([getJar(jarId), getGlobalWallet()])
      .then(([jarResult, walletResult]) => {
        setJar(jarResult);
        setGlobalWallet(walletResult);
      })
      .catch((error) => toast.error(getApiErrorMessage(error, "Could not load this jar")))
      .finally(() => setIsLoading(false));
  }, [jarId]);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading...</p>;
  }

  if (!jar) {
    return <p className="text-sm text-muted-foreground">This jar could not be found.</p>;
  }

  const progress = Math.min(100, Math.round((jar.balance / jar.targetAmount) * 100));

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <Link href="/" className="mb-2 inline-block text-sm text-muted-foreground hover:text-foreground">
        ← Back to jars
      </Link>
      <Card>
        <CardHeader className="flex-row items-start justify-between">
          <div>
            <CardTitle>{jar.name}</CardTitle>
            <CardDescription>
              Target {new Date(jar.targetDate).toLocaleDateString("en-IN")}
            </CardDescription>
          </div>
          <StatusBadge jar={jar} />
        </CardHeader>
        <CardContent className="space-y-4">
          <Progress value={progress} />
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-semibold tabular-nums">
              {formatAmount(jar.balance, hideAmounts)}
            </span>
            <span className="text-sm text-muted-foreground">
              of {formatAmount(jar.targetAmount, hideAmounts)}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <AddMoneyJarDialog
              jar={jar}
              globalWallet={globalWallet}
              onJarUpdated={setJar}
              onGlobalWalletUpdated={setGlobalWallet}
            />
            <EditJarDialog jar={jar} onUpdated={setJar} />
            {jar.isTargetMet && <WithdrawJarDialog jar={jar} />}
            <CancelJarDialog jar={jar} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
