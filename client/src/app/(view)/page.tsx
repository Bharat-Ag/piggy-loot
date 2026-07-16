import { auth } from "@/auth";
import { GlobalWalletCard } from "@/components/wallet/global-wallet-card";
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
      <GlobalWalletCard />
      <JarsSection />
    </div>
  );
}
