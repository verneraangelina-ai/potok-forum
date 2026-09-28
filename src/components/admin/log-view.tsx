"use client";

import { useMemo } from "react";

import {
  createAdminColumnHelper,
  DataTable,
  type DataTableColumns,
} from "@/components/admin/data-table";
import { FilterBar, SelectFilter, TablePagination } from "@/components/admin/table-controls";
import { DateTime } from "@/components/date-time";
import { Badge } from "@/components/ui/badge";
import { ModerationAction, type ModerationTargetType } from "@/generated/prisma/enums";
import type { AdminLogRow, Paged } from "@/lib/admin-types";
import { MODERATION_ACTION_LABELS } from "@/lib/constants";

const TARGET_LABELS: Record<ModerationTargetType, string> = {
  BOARD: "Ветка",
  POST: "Пост",
  COMMENT: "Комментарий",
  REPORT: "Жалоба",
  BAN: "Бан",
  STAFF: "Сотрудник",
};

const DETAIL_LABELS: Record<string, string> = {
  reason: "причина",
  title: "заголовок",
  from: "из",
  to: "в",
  postId: "пост",
  reports: "жалоб",
  decision: "решение",
  duration: "срок",
  expiresAt: "до",
  username: "логин",
  role: "роль",
  slug: "адрес",
  changed: "изменено",
  order: "порядок",
  sourceType: "источник",
  sourceId: "№",
};

function formatDetailValue(value: unknown): string {
  if (Array.isArray(value)) return value.join(", ");
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function Details({ json }: { json: string }) {
  let entries: Array<[string, unknown]> = [];
  try {
    const parsed: unknown = JSON.parse(json);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      entries = Object.entries(parsed as Record<string, unknown>);
    }
  } catch {
    return <span className="text-muted-foreground">—</span>;
  }
  if (entries.length === 0) return <span className="text-muted-foreground">—</span>;
  return (
    <dl className="flex flex-col gap-0.5 text-xs">
      {entries.map(([key, value]) => (
        <div key={key} className="flex gap-1.5">
          <dt className="shrink-0 text-muted-foreground">{DETAIL_LABELS[key] ?? key}:</dt>
          <dd className="line-clamp-2 break-words">{formatDetailValue(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

const helper = createAdminColumnHelper<AdminLogRow>();

export function LogView({
  data,
  staffOptions,
}: {
  data: Paged<AdminLogRow>;
  staffOptions: Array<{ id: number; username: string }>;
}) {
  const columns = useMemo<DataTableColumns<AdminLogRow>>(
    () =>
      helper.columns([
        helper.accessor("createdAt", {
          header: "Когда",
          cell: ({ getValue }) => <DateTime date={getValue()} className="text-muted-foreground" />,
        }),
        helper.accessor("staff", { header: "Сотрудник", meta: { className: "font-medium" } }),
        helper.display({
          id: "action",
          header: "Действие",
          cell: ({ row }) => (
            <Badge variant="secondary">{MODERATION_ACTION_LABELS[row.original.action]}</Badge>
          ),
        }),
        helper.display({
          id: "target",
          header: "Объект",
          cell: ({ row }) => (
            <span className="whitespace-nowrap">
              {TARGET_LABELS[row.original.targetType]}
              {row.original.targetId !== "*" ? ` #${row.original.targetId}` : ""}
            </span>
          ),
        }),
        helper.display({
          id: "details",
          header: "Подробности",
          meta: { className: "min-w-56 max-w-md whitespace-normal" },
          cell: ({ row }) => <Details json={row.original.details} />,
        }),
      ]),
    [],
  );

  return (
    <>
      <FilterBar>
        <SelectFilter
          param="staff"
          label="Сотрудник"
          allLabel="Все сотрудники"
          options={staffOptions.map((staff) => ({
            value: String(staff.id),
            label: staff.username,
          }))}
        />
        <SelectFilter
          param="action"
          label="Тип действия"
          allLabel="Все действия"
          className="sm:w-64"
          options={Object.values(ModerationAction).map((action) => ({
            value: action,
            label: MODERATION_ACTION_LABELS[action],
          }))}
        />
      </FilterBar>
      <DataTable
        caption="Журнал модерации"
        columns={columns}
        data={data.rows}
        emptyTitle="Записей нет"
        emptyDescription="Действия модераторов появятся здесь."
      />
      <TablePagination page={data.page} pageSize={data.pageSize} total={data.total} />
    </>
  );
}
