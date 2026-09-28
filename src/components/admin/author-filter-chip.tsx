"use client";

import { UserRound, X } from "lucide-react";

import { useUrlParams } from "@/hooks/use-url-params";
import { shortId } from "@/lib/format";

/** Показывает активный фильтр «все публикации автора» с возможностью его снять. */
export function AuthorFilterChip() {
  const { searchParams, setParams } = useUrlParams();
  const anonId = searchParams.get("anonId");
  const ipHash = searchParams.get("ipHash");
  if (!anonId && !ipHash) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-accent px-3 py-1 text-xs">
      <UserRound className="size-3.5" aria-hidden />
      Автор: {anonId ? shortId(anonId, 4) : "—"} / {ipHash ? shortId(ipHash, 4) : "—"}
      <button
        type="button"
        onClick={() => setParams({ anonId: null, ipHash: null })}
        className="ml-1 text-muted-foreground hover:text-foreground"
        aria-label="Снять фильтр по автору"
      >
        <X className="size-3.5" />
      </button>
    </span>
  );
}

export function authorFilterHref(base: string, anonId: string, ipHash: string) {
  const params = new URLSearchParams({ anonId, ipHash, status: "all" });
  return `${base}?${params.toString()}`;
}
