import { auth } from "@/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function DashboardPage() {
  const session = await auth();

  return (
    <Card className="max-w-lg">
      <CardHeader>
        <CardTitle>Welcome, {session?.user?.name}</CardTitle>
        <CardDescription>
          Authentication is wired up. The wallet dashboard (balance, transactions, send money)
          lands in the next phases.
        </CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        Signed in as {session?.user?.email}.
      </CardContent>
    </Card>
  );
}
