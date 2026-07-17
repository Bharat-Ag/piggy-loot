"use client";

import { useEffect, useState } from "react";
import { Target, TrendingUp } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getJars } from "@/services/wallet.service";
import { useHideAmounts } from "@/hooks/use-hide-amounts";
import { formatAmount } from "@/lib/format";
import type { Jar } from "@/types/wallet";

export function JarsOverviewCard() {
  const [jars, setJars] = useState<Jar[]>([]);
  const { hideAmounts } = useHideAmounts();

  useEffect(() => {
    getJars()
      .then(setJars)
      .catch(() => undefined);
  }, []);

  const totalSaved = jars.reduce((sum, jar) => sum + jar.balance, 0);
  const activeCount = jars.filter((jar) => jar.status === "ACTIVE").length;
  const completedCount = jars.filter((jar) => jar.status === "COMPLETED").length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Jars overview</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Target className="size-4" />
            Saved across jars
          </div>
          <span className="font-medium tabular-nums">{formatAmount(totalSaved, hideAmounts)}</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <TrendingUp className="size-4" />
            Active / goal reached
          </div>
          <span className="font-medium tabular-nums">
            {activeCount} / {completedCount}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
