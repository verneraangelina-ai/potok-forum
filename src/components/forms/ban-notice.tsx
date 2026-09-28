import { Ban } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { BanNotice as BanNoticeData } from "@/lib/action-result";
import { formatBanExpiry } from "@/lib/format";

/** Сообщение заблокированному посетителю: причина и срок бана. */
export function BanNotice({ ban, className }: { ban: BanNoticeData; className?: string }) {
  return (
    <Alert variant="destructive" className={className}>
      <Ban />
      <AlertTitle>Вы заблокированы</AlertTitle>
      <AlertDescription>
        <p>
          Причина: <span className="font-medium">{ban.reason}</span>
        </p>
        <p suppressHydrationWarning>Срок: {formatBanExpiry(ban.expiresAt)}</p>
      </AlertDescription>
    </Alert>
  );
}
