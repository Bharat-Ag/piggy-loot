"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { JarCard } from "./jar-card";
import { CreateJarDialog } from "./create-jar-dialog";
import { getJars } from "@/services/wallet.service";
import { getApiErrorMessage } from "@/services/api";
import type { Jar } from "@/types/wallet";

export function JarsSection() {
  const [jars, setJars] = useState<Jar[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getJars()
      .then(setJars)
      .catch((error) => toast.error(getApiErrorMessage(error, "Could not load your jars")))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">Your jars</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {jars.map((jar) => (
          <JarCard key={jar.id} jar={jar} />
        ))}
        <CreateJarDialog onCreated={(jar) => setJars((prev) => [jar, ...prev])} />
      </div>
      {!isLoading && jars.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No jars yet - create one above to start saving toward a goal.
        </p>
      )}
    </div>
  );
}
