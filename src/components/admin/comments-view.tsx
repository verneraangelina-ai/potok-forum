"use client";

import {
  ArchiveRestore,
  Ban,
  CornerDownRight,
  ExternalLink,
  MoreHorizontal,
  Trash2,
  UserSearch,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { AuthorFilterChip, authorFilterHref } from "@/components/admin/author-filter-chip";
import {
  createAdminColumnHelper,
  DataTable,
  type DataTableColumns,
} from "@/components/admin/data-table";
import { IdentityCell } from "@/components/admin/identity-cell";
import { DeletedBadge } from "@/components/admin/status-badges";
import {
  FilterBar,
  SearchFilter,
  SegmentFilter,
  SelectFilter,
  TablePagination,
} from "@/components/admin/table-controls";
import { RelativeTime } from "@/components/date-time";
import { BanDialog, DeleteDialog } from "@/components/moderation/moderation-dialogs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useActionRunner } from "@/hooks/use-action-runner";
import { useUrlParams } from "@/hooks/use-url-params";
import type { AdminCommentRow, BoardOption, Paged } from "@/lib/admin-types";
import { formatDateTime } from "@/lib/format";
import {
  banAuthorAction,
  deleteCommentsAction,
  restoreCommentsAction,
} from "@/server/actions/admin/content";

type DialogState =
  | { kind: "delete"; ids: number[]; onDone?: () => void }
  | { kind: "ban"; comment: AdminCommentRow }
  | null;

const STATUS_OPTIONS = [
  { value: "active", label: "Активные" },
  { value: "deleted", label: "Удалённые" },
  { value: "all", label: "Все" },
] as const;

const helper = createAdminColumnHelper<AdminCommentRow>();

function PostFilterChip() {
  const { searchParams, setParams } = useUrlParams();
  const postId = searchParams.get("post");
  if (!postId) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-accent px-3 py-1 text-xs">
      Пост #{postId}
      <button
        type="button"
        onClick={() => setParams({ post: null })}
        className="ml-1 text-muted-foreground hover:text-foreground"
        aria-label="Снять фильтр по посту"
      >
        <X className="size-3.5" />
      </button>
    </span>
  );
}

export function CommentsView({
  data,
  sort,
  boards,
}: {
  data: Paged<AdminCommentRow>;
  sort: { id: string; desc: boolean };
  boards: BoardOption[];
}) {
  const [dialog, setDialog] = useState<DialogState>(null);
  const { run } = useActionRunner();

  const columns = useMemo<DataTableColumns<AdminCommentRow>>(
    () =>
      helper.columns([
        helper.display({
          id: "comment",
          header: "Комментарий",
          meta: { className: "min-w-64 max-w-md whitespace-normal" },
          cell: ({ row }) => {
            const comment = row.original;
            return (
              <div className="flex flex-col gap-1">
                <p className="line-clamp-3 text-sm">{comment.excerpt || "—"}</p>
                <div className="flex flex-wrap items-center gap-1">
                  <Link
                    href={comment.contextUrl}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-[0.7rem] text-muted-foreground hover:text-foreground hover:underline"
                  >
                    <CornerDownRight className="size-3" aria-hidden />#{comment.id} · в контексте
                  </Link>
                  {comment.isReply ? <Badge variant="outline">Ответ</Badge> : null}
                  {comment.pendingReports > 0 ? (
                    <Badge variant="destructive">Жалоб: {comment.pendingReports}</Badge>
                  ) : null}
                  {comment.deletion ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span>
                          <DeletedBadge />
                        </span>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        {comment.deletion.reason ?? "Без причины"} · {comment.deletion.by ?? "—"} ·{" "}
                        {formatDateTime(comment.deletion.deletedAt)}
                      </TooltipContent>
                    </Tooltip>
                  ) : null}
                </div>
              </div>
            );
          },
        }),
        helper.display({
          id: "post",
          header: "Пост",
          meta: { className: "min-w-48 max-w-xs whitespace-normal" },
          cell: ({ row }) => (
            <div className="flex flex-col gap-0.5">
              <span
                className={
                  row.original.post.isDeleted
                    ? "text-muted-foreground line-through"
                    : "line-clamp-2"
                }
              >
                {row.original.post.title}
              </span>
              <span className="text-xs text-muted-foreground">{row.original.board.title}</span>
            </div>
          ),
        }),
        helper.display({
          id: "author",
          header: "Автор",
          meta: { className: "min-w-40" },
          cell: ({ row }) => (
            <div className="flex flex-col gap-1">
              <span className="max-w-40 truncate">{row.original.authorName}</span>
              <IdentityCell anonId={row.original.anonId} ipHash={row.original.ipHash} />
            </div>
          ),
        }),
        helper.accessor("createdAt", {
          header: "Создан",
          enableSorting: true,
          cell: ({ getValue }) => (
            <RelativeTime date={getValue()} className="text-muted-foreground" />
          ),
        }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">Действия</span>,
          meta: { className: "w-10" },
          cell: ({ row }) => {
            const comment = row.original;
            return (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Действия с комментарием #${comment.id}`}
                  >
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuItem asChild>
                    <Link href={comment.contextUrl} target="_blank">
                      <ExternalLink />
                      Открыть в контексте
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      href={authorFilterHref("/admin/comments", comment.anonId, comment.ipHash)}
                    >
                      <UserSearch />
                      Все комментарии автора
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {comment.deletion ? (
                    <DropdownMenuItem
                      onSelect={() => run(() => restoreCommentsAction({ ids: [comment.id] }))}
                    >
                      <ArchiveRestore />
                      Восстановить
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => setDialog({ kind: "delete", ids: [comment.id] })}
                    >
                      <Trash2 />
                      Удалить
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => setDialog({ kind: "ban", comment })}
                  >
                    <Ban />
                    Забанить автора
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            );
          },
        }),
      ]),
    [run],
  );

  return (
    <>
      <FilterBar>
        <SearchFilter placeholder="Поиск по тексту" />
        <SelectFilter
          param="board"
          label="Ветка"
          allLabel="Все ветки"
          options={boards.map((board) => ({ value: String(board.id), label: board.title }))}
        />
        <SegmentFilter
          param="status"
          label="Статус"
          options={STATUS_OPTIONS}
          defaultValue="active"
        />
        <AuthorFilterChip />
        <PostFilterChip />
      </FilterBar>

      <DataTable
        caption="Комментарии"
        columns={columns}
        data={data.rows}
        sort={sort}
        selectable
        emptyTitle="Комментариев не найдено"
        rowClassName={(comment) => (comment.deletion ? "opacity-60" : undefined)}
        bulkActions={(selected, clear) => {
          const ids = selected.map((comment) => comment.id);
          return (
            <>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => setDialog({ kind: "delete", ids, onDone: clear })}
              >
                <Trash2 />
                Удалить
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={async () => (await run(() => restoreCommentsAction({ ids }))) && clear()}
              >
                <ArchiveRestore />
                Восстановить
              </Button>
            </>
          );
        }}
      />
      <TablePagination page={data.page} pageSize={data.pageSize} total={data.total} />

      <DeleteDialog
        open={dialog?.kind === "delete"}
        onOpenChange={(open) => !open && setDialog(null)}
        title={
          dialog?.kind === "delete" && dialog.ids.length > 1
            ? `Удалить комментарии (${dialog.ids.length})`
            : "Удалить комментарий"
        }
        description="Если у комментария есть ответы, в дереве останется пометка «[удалено модератором]»."
        onConfirm={async (reason) => {
          if (dialog?.kind !== "delete") return false;
          const ok = await run(() => deleteCommentsAction({ ids: dialog.ids, reason }));
          if (ok) dialog.onDone?.();
          return ok;
        }}
      />
      <BanDialog
        open={dialog?.kind === "ban"}
        onOpenChange={(open) => !open && setDialog(null)}
        title="Забанить автора комментария"
        allowDelete={dialog?.kind === "ban" && !dialog.comment.deletion}
        onConfirm={async (result) => {
          if (dialog?.kind !== "ban") return false;
          return run(() =>
            banAuthorAction({ targetType: "COMMENT", targetId: dialog.comment.id, ...result }),
          );
        }}
      />
    </>
  );
}
