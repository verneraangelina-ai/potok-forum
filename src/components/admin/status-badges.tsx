import { CircleCheck, CircleDashed, CircleX, Clock, Undo2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { ReportStatus } from "@/generated/prisma/enums";
import { REPORT_STATUS_LABELS } from "@/lib/constants";

/** Статусы всегда подписаны текстом и иконкой — цвет лишь дополняет. */
export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  if (status === "PENDING") {
    return (
      <Badge variant="outline" className="gap-1 border-warning/40 text-warning">
        <Clock aria-hidden />
        {REPORT_STATUS_LABELS.PENDING}
      </Badge>
    );
  }
  if (status === "RESOLVED") {
    return (
      <Badge variant="outline" className="gap-1 border-success/40 text-success">
        <CircleCheck aria-hidden />
        {REPORT_STATUS_LABELS.RESOLVED}
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="gap-1 text-muted-foreground">
      <CircleX aria-hidden />
      {REPORT_STATUS_LABELS.REJECTED}
    </Badge>
  );
}

export type BanState = "active" | "expired" | "revoked";

export function BanStateBadge({ state }: { state: BanState }) {
  if (state === "active") {
    return (
      <Badge variant="outline" className="gap-1 border-destructive/40 text-destructive">
        <Clock aria-hidden />
        Действует
      </Badge>
    );
  }
  if (state === "revoked") {
    return (
      <Badge variant="outline" className="gap-1 text-muted-foreground">
        <Undo2 aria-hidden />
        Снят
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="gap-1 text-muted-foreground">
      <CircleDashed aria-hidden />
      Истёк
    </Badge>
  );
}

export function DeletedBadge() {
  return (
    <Badge variant="outline" className="gap-1 border-destructive/40 text-destructive">
      <CircleX aria-hidden />
      Удалено
    </Badge>
  );
}
