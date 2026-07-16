import Link from "next/link";

import { auth } from "@/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GlobalWalletCard } from "@/components/wallet/global-wallet-card";
import { JarsOverviewCard } from "@/components/wallet/jars-overview-card";
import { JarsSection } from "@/components/wallet/jars-section";

export default async function DashboardPage() {
  const session = await auth();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold">
          Good to see you, {session?.user?.name?.split(" ")[0]}
        </h1>
        <p className="text-sm text-muted-foreground">
          Keep an eye on your savings jars and top up your wallet.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[2fr_1fr]">
        <GlobalWalletCard />
        <JarsOverviewCard />
      </div>
      <JarsSection />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent activity</CardTitle>
          <CardDescription>
            A full activity log is coming in a later phase.{" "}
            <Link href="/transactions" className="underline underline-offset-2">
              Learn more
            </Link>
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          For now, check a jar&apos;s own page for its current balance.
        </CardContent>
      </Card>
    </div>
  );
}
