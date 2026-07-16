"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getApiErrorMessage } from "@/services/api";
import { searchPersonByPhone, type PersonSearchResult } from "@/services/user.service";

export function PersonSearch() {
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<PersonSearchResult | null>(null);
  const [error, setError] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setResult(null);
    setIsSearching(true);
    try {
      setResult(await searchPersonByPhone(phone));
    } catch (searchError) {
      setError(getApiErrorMessage(searchError, "Could not find that person"));
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="relative w-full sm:w-auto">
      <form className="flex items-center gap-1" onSubmit={onSubmit}>
        <Input
          aria-label="Search person by phone number"
          className="h-8 w-full sm:w-48"
          inputMode="numeric"
          maxLength={10}
          placeholder="Search phone number"
          value={phone}
          onChange={(event) => {
            setPhone(event.target.value.replace(/\D/g, ""));
            setError("");
            setResult(null);
          }}
        />
        <Button
          aria-label="Search person"
          disabled={isSearching}
          size="icon-sm"
          type="submit"
          variant="ghost"
        >
          <Search />
        </Button>
      </form>
      {(result || error) && (
        <div className="absolute right-0 z-20 mt-2 w-64 rounded-lg border bg-popover p-3 text-sm shadow-lg">
          {result ? (
            <Link
              href={`/people/${result.id}?name=${encodeURIComponent(result.name)}&phone=${result.phone}`}
              className="-m-1 block rounded-md p-1 hover:bg-muted"
              onClick={() => setResult(null)}
            >
              <p className="font-medium">{result.name}</p>
              <p className="text-muted-foreground">{result.phone}</p>
            </Link>
          ) : (
            <p className="text-destructive">{error}</p>
          )}
        </div>
      )}
    </div>
  );
}
