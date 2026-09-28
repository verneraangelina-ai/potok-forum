"use client";

import { Copy, Fingerprint, Network } from "lucide-react";
import { toast } from "sonner";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { shortId } from "@/lib/format";

function CopyChip({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Copy;
  label: string;
  value: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              toast.success(`${label} скопирован`);
            } catch {
              toast.error("Не удалось скопировать");
            }
          }}
          className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 font-mono text-[0.7rem] text-muted-foreground transition-colors hover:text-foreground"
          aria-label={`Скопировать ${label}`}
        >
          <Icon className="size-3" aria-hidden />
          {shortId(value, 4)}
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs font-mono text-xs break-all">
        {label}: {value}
      </TooltipContent>
    </Tooltip>
  );
}

/** anonId и хеш IP автора в сокращённом виде; клик копирует полное значение. */
export function IdentityCell({ anonId, ipHash }: { anonId: string | null; ipHash: string | null }) {
  return (
    <div className="flex flex-wrap gap-1">
      {anonId ? <CopyChip icon={Fingerprint} label="anonId" value={anonId} /> : null}
      {ipHash ? <CopyChip icon={Network} label="ipHash" value={ipHash} /> : null}
    </div>
  );
}
