import { JarDetailClient } from "@/components/wallet/jar-detail-client";

export default async function JarDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <JarDetailClient jarId={id} />;
}
