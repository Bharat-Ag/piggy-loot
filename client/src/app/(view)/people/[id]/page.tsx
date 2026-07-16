import Link from "next/link";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function PersonPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string; phone?: string }>;
}) {
  const { name, phone } = await searchParams;

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
        ← Back to jars
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>{name ?? "Person"}</CardTitle>
          <CardDescription>{phone}</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Sending money to this person is coming in a later phase.
        </CardContent>
      </Card>
    </div>
  );
}
