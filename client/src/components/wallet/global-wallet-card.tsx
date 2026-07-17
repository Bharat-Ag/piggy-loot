"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PiggyBank } from "lucide-react";

import { AddMoneyGlobalDialog } from "./add-money-global-dialog";
import { getGlobalWallet } from "@/services/wallet.service";
import { getApiErrorMessage } from "@/services/api";
import { useHideAmounts } from "@/hooks/use-hide-amounts";
import { formatAmount } from "@/lib/format";
import type { GlobalWallet } from "@/types/wallet";

export function GlobalWalletCard() {
  const [wallet, setWallet] = useState<GlobalWallet | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { hideAmounts } = useHideAmounts();

  useEffect(() => {
    getGlobalWallet()
      .then(setWallet)
      .catch((error) => toast.error(getApiErrorMessage(error, "Could not load your wallet")))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="relative overflow-hidden rounded-xl bg-linear-to-br from-violet-600 to-indigo-700 p-6 text-white">
      <PiggyBank className="pointer-events-none absolute -bottom-6 -right-6 size-40 text-white/15" />
      <div className="relative space-y-4">
        <div>
          <p className="text-sm text-white/80">Total wallet balance</p>
          <p className="text-3xl font-semibold tabular-nums">
            {isLoading ? "..." : formatAmount(wallet?.balance ?? 0, hideAmounts)}
          </p>
        </div>
        {wallet && <AddMoneyGlobalDialog onCredited={setWallet} />}
      </div>
    </div>
  );
}
