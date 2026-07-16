"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AddMoneyGlobalDialog } from "./add-money-global-dialog";
import { getGlobalWallet } from "@/services/wallet.service";
import { getApiErrorMessage } from "@/services/api";
import type { GlobalWallet } from "@/types/wallet";

export function GlobalWalletCard() {
  const [wallet, setWallet] = useState<GlobalWallet | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getGlobalWallet()
      .then(setWallet)
      .catch((error) => toast.error(getApiErrorMessage(error, "Could not load your wallet")))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between">
        <div>
          <CardTitle>Wallet balance</CardTitle>
          <CardDescription>Add money here, then move it into your jars.</CardDescription>
        </div>
        {wallet && <AddMoneyGlobalDialog onCredited={setWallet} />}
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold tabular-nums">
          {isLoading ? "..." : `₹${wallet?.balance.toLocaleString("en-IN")}`}
        </p>
      </CardContent>
    </Card>
  );
}
