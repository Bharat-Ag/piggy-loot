import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { Jar } from "@/types/wallet";

function StatusBadge({ jar }: { jar: Jar }) {
  if (jar.status === "COMPLETED") {
    return <Badge className="bg-emerald-600 text-white">Goal reached</Badge>;
  }
  if (jar.isOverdue) {
    return <Badge variant="destructive">Overdue</Badge>;
  }
  return <Badge variant="secondary">On track</Badge>;
}

export function JarCard({ jar }: { jar: Jar }) {
  const progress = Math.min(100, Math.round((jar.balance / jar.targetAmount) * 100));

  return (
    <Link href={`/jars/${jar.id}`}>
      <Card className="h-full transition-colors hover:border-foreground/40">
        <CardHeader className="flex-row items-start justify-between">
          <CardTitle className="text-base">{jar.name}</CardTitle>
          <StatusBadge jar={jar} />
        </CardHeader>
        <CardContent className="space-y-3">
          <Progress value={progress} />
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-medium tabular-nums">₹{jar.balance.toLocaleString("en-IN")}</span>
            <span className="text-muted-foreground">
              of ₹{jar.targetAmount.toLocaleString("en-IN")}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Target {new Date(jar.targetDate).toLocaleDateString("en-IN")}
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}
