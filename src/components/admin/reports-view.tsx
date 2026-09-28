"use client";

import {
  Ban,
  CheckCheck,
  ExternalLink,
  FileText,
  Flag,
  MessageSquare,
  Quote,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import {
  createAdminColumnHelper,
  DataTable,
  type DataTableColumns,
} from "@/components/admin/data-table";
import { IdentityCell } from "@/components/admin/identity-cell";
import { ReportStatusBadge } from "@/components/admin/status-badges";
import { SegmentFilter, TablePagination } from "@/components/admin/table-controls";
import { DateTime, RelativeTime } from "@/components/date-time";
import { EmptyState } from "@/components/empty-state";
import { BanDialog, DeleteDialog } from "@/components/moderation/moderation-dialogs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useActionRunner } from "@/hooks/use-action-runner";
import type { Paged, ReportGroup, ReportHistoryRow } from "@/lib/admin-types";
import { REPORT_REASON_LABELS } from "@/lib/constants";
import { formatCount, REPORT_FORMS } from "@/lib/format";
import { decideReportsAction } from "@/server/actions/admin/moderation";

const TABS = [
  { value: "pending", label: "В ожидании" },
  { value: "resolved", label: "Принятые" },
  { value: "rejected", label: "Отклонённые" },
] as const;

export function ReportsTabs() {
  return (
    <SegmentFilter param="status" label="Статус жалоб" options={TABS} defaultValue="pending" />
  );
}

type DialogState = { kind: "delete" | "ban"; group: ReportGroup } | null;

/** Очередь жалоб в ожидании: по одной карточке на объект. */
export function PendingReports({ groups }: { groups: ReportGroup[] }) {
  const [dialog, setDialog] = useState<DialogState>(null);
  const { run, pending } = useActionRunner();

  if (groups.length === 0) {
    return (
      <EmptyState
        icon={CheckCheck}
        title="Очередь пуста"
        description="Все жалобы обработаны. Новые появятся здесь автоматически."
      />
    );
  }

  return (
    <>
      <div className="flex flex-col gap-3">
        {groups.map((group) => (
          <ReportCard
            key={group.key}
            group={group}
            busy={pending}
            onDelete={() => setDialog({ kind: "delete", group })}
            onBan={() => setDialog({ kind: "ban", group })}
            onReject={() =>
              run(() =>
                decideReportsAction({
                  targetType: group.targetType,
                  targetId: group.targetId,
                  decision: "reject",
                }),
              )
            }
          />
        ))}
      </div>

      <DeleteDialog
        open={dialog?.kind === "delete"}
        onOpenChange={(open) => !open && setDialog(null)}
        title={dialog?.group.targetType === "COMMENT" ? "Удалить комментарий" : "Удалить пост"}
        description="Все жалобы на этот объект будут отмечены как принятые."
        onConfirm={async (reason) => {
          if (!dialog) return false;
          return run(() =>
            decideReportsAction({
              targetType: dialog.group.targetType,
              targetId: dialog.group.targetId,
              decision: "delete",
              reason,
            }),
          );
        }}
      />
      <BanDialog
        open={dialog?.kind === "ban"}
        onOpenChange={(open) => !open && setDialog(null)}
        title="Удалить и забанить автора"
        description="Объект будет удалён, автор получит бан по anonId и хешу IP, жалобы — приняты."
        allowDelete={false}
        confirmLabel="Удалить и забанить"
        onConfirm={async ({ reason, duration }) => {
          if (!dialog) return false;
          return run(() =>
            decideReportsAction({
              targetType: dialog.group.targetType,
              targetId: dialog.group.targetId,
              decision: "delete_ban",
              reason,
              banDuration: duration,
            }),
          );
        }}
      />
    </>
  );
}

function ReportCard({
  group,
  busy,
  onDelete,
  onBan,
  onReject,
}: {
  group: ReportGroup;
  busy: boolean;
  onDelete: () => void;
  onBan: () => void;
  onReject: () => void;
}) {
  const target = group.target;
  const TypeIcon = group.targetType === "POST" ? FileText : MessageSquare;

  return (
    <article className="glow-border rounded-2xl surface p-4 sm:p-5">
      <header className="flex flex-wrap items-center gap-2 text-sm">
        <Badge variant="outline" className="gap-1">
          <TypeIcon aria-hidden />
          {group.targetType === "POST" ? "Пост" : "Комментарий"} #{group.targetId}
        </Badge>
        <Badge variant="destructive" className="gap-1">
          <Flag aria-hidden />
          {formatCount(group.count, REPORT_FORMS)}
        </Badge>
        {group.reasons.map(({ reason, count }) => (
          <Badge key={reason} variant="secondary">
            {REPORT_REASON_LABELS[reason]}
            {count > 1 ? ` ×${count}` : ""}
          </Badge>
        ))}
        <span className="ml-auto text-xs text-muted-foreground">
          последняя <RelativeTime date={group.lastAt} />
        </span>
      </header>

      {target ? (
        <div className="mt-3 rounded-xl border border-border bg-background/40 p-3">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
            <span>{target.board}</span>
            <span aria-hidden>·</span>
            <span className="font-medium text-foreground">{target.authorName}</span>
            <span aria-hidden>·</span>
            <RelativeTime date={target.createdAt} />
            {target.isDeleted ? <Badge variant="outline">уже удалён</Badge> : null}
            <IdentityCell anonId={target.anonId} ipHash={target.ipHash} />
          </div>
          {target.type === "POST" ? (
            <div className="mt-2 flex gap-3">
              {target.imageUrl ? (
                <div className="relative size-20 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                  <Image src={target.imageUrl} alt="" fill sizes="80px" className="object-cover" />
                </div>
              ) : null}
              <div className="min-w-0">
                <p className="font-medium">{target.title}</p>
                {target.linkUrl ? (
                  <p className="truncate text-xs text-muted-foreground">{target.linkUrl}</p>
                ) : null}
                {target.excerpt ? (
                  <p className="mt-1 line-clamp-4 text-sm text-muted-foreground">
                    {target.excerpt}
                  </p>
                ) : null}
              </div>
            </div>
          ) : (
            <>
              <p className="mt-1 text-xs text-muted-foreground">В посте «{target.postTitle}»</p>
              <p className="mt-1 line-clamp-5 text-sm">{target.excerpt}</p>
            </>
          )}
          <Link
            href={target.url}
            target="_blank"
            className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ExternalLink className="size-3.5" aria-hidden />
            Открыть на сайте
          </Link>
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">Объект жалобы больше не существует.</p>
      )}

      {group.details.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-1.5">
          {group.details.map((detail, index) => (
            <li key={index} className="flex gap-2 text-sm text-muted-foreground">
              <Quote className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {detail}
            </li>
          ))}
        </ul>
      ) : null}

      <footer className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="destructive" onClick={onDelete} disabled={busy}>
          <Trash2 />
          Удалить
        </Button>
        <Button size="sm" variant="destructive" onClick={onBan} disabled={busy}>
          <Ban />
          Удалить и забанить
        </Button>
        <Button size="sm" variant="outline" onClick={onReject} disabled={busy}>
          <X />
          Отклонить
        </Button>
        <span className="ml-auto self-center text-xs text-muted-foreground">
          первая: <DateTime date={group.firstAt} />
        </span>
      </footer>
    </article>
  );
}

const helper = createAdminColumnHelper<ReportHistoryRow>();

/** История обработанных жалоб. */
export function ReportHistory({ data }: { data: Paged<ReportHistoryRow> }) {
  const columns = useMemo<DataTableColumns<ReportHistoryRow>>(
    () =>
      helper.columns([
        helper.display({
          id: "target",
          header: "Объект",
          meta: { className: "min-w-64 max-w-md whitespace-normal" },
          cell: ({ row }) => {
            const report = row.original;
            return (
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">
                  {report.targetType === "POST" ? "Пост" : "Комментарий"} #{report.targetId}
                </span>
                {report.url ? (
                  <Link href={report.url} target="_blank" className="line-clamp-2 hover:underline">
                    {report.preview}
                  </Link>
                ) : (
                  <span className="line-clamp-2">{report.preview}</span>
                )}
              </div>
            );
          },
        }),
        helper.display({
          id: "reason",
          header: "Причина",
          meta: { className: "max-w-xs whitespace-normal" },
          cell: ({ row }) => (
            <div className="flex flex-col gap-0.5">
              <span>{REPORT_REASON_LABELS[row.original.reason]}</span>
              {row.original.details ? (
                <span className="line-clamp-2 text-xs text-muted-foreground">
                  {row.original.details}
                </span>
              ) : null}
            </div>
          ),
        }),
        helper.display({
          id: "status",
          header: "Статус",
          cell: ({ row }) => <ReportStatusBadge status={row.original.status} />,
        }),
        helper.display({
          id: "resolved",
          header: "Решение",
          cell: ({ row }) => (
            <div className="flex flex-col gap-0.5 text-xs text-muted-foreground">
              <span className="text-foreground">{row.original.resolvedBy ?? "—"}</span>
              {row.original.resolvedAt ? <DateTime date={row.original.resolvedAt} /> : null}
            </div>
          ),
        }),
        helper.display({
          id: "created",
          header: "Подана",
          cell: ({ row }) => (
            <RelativeTime date={row.original.createdAt} className="text-muted-foreground" />
          ),
        }),
      ]),
    [],
  );

  return (
    <>
      <DataTable
        caption="История жалоб"
        columns={columns}
        data={data.rows}
        emptyTitle="Здесь пока пусто"
        emptyDescription="Обработанные жалобы появятся в этом списке."
      />
      <TablePagination page={data.page} pageSize={data.pageSize} total={data.total} />
    </>
  );
}
