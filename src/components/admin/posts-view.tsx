"use client";

import {
  ArchiveRestore,
  Ban,
  ExternalLink,
  FolderInput,
  ImageIcon,
  Link2,
  Lock,
  LockOpen,
  MessageSquare,
  MoreHorizontal,
  Pin,
  PinOff,
  Trash2,
  UserSearch,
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
import { BanDialog, DeleteDialog, MoveDialog } from "@/components/moderation/moderation-dialogs";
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
import type { AdminPostRow, BoardOption, Paged } from "@/lib/admin-types";
import { formatDateTime } from "@/lib/format";
import {
  banAuthorAction,
  deletePostsAction,
  lockPostsAction,
  movePostsAction,
  pinPostsAction,
  restorePostsAction,
} from "@/server/actions/admin/content";

type DialogState =
  | { kind: "delete"; ids: number[]; onDone?: () => void }
  | { kind: "move"; ids: number[]; onDone?: () => void }
  | { kind: "ban"; post: AdminPostRow }
  | null;

const STATUS_OPTIONS = [
  { value: "active", label: "Активные" },
  { value: "deleted", label: "Удалённые" },
  { value: "all", label: "Все" },
] as const;

const helper = createAdminColumnHelper<AdminPostRow>();

export function PostsView({
  data,
  sort,
  boards,
  moveTargets,
}: {
  data: Paged<AdminPostRow>;
  sort: { id: string; desc: boolean };
  /** Все ветки (для фильтра), включая удалённые. */
  boards: BoardOption[];
  /** Неудалённые ветки — куда можно перенести пост. */
  moveTargets: BoardOption[];
}) {
  const [dialog, setDialog] = useState<DialogState>(null);
  const { run } = useActionRunner();

  const columns = useMemo<DataTableColumns<AdminPostRow>>(
    () =>
      helper.columns([
        helper.accessor("title", {
          header: "Пост",
          enableSorting: true,
          meta: { className: "min-w-64 max-w-md whitespace-normal" },
          cell: ({ row }) => {
            const post = row.original;
            return (
              <div className="flex flex-col gap-1">
                <Link
                  href={post.url}
                  target="_blank"
                  className="leading-snug font-medium hover:underline"
                >
                  {post.title}
                </Link>
                {post.excerpt ? (
                  <p className="line-clamp-2 text-xs text-muted-foreground">{post.excerpt}</p>
                ) : null}
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[0.7rem] text-muted-foreground">#{post.id}</span>
                  {post.hasImage ? (
                    <ImageIcon
                      className="size-3.5 text-muted-foreground"
                      aria-label="С картинкой"
                    />
                  ) : null}
                  {post.hasLink ? (
                    <Link2 className="size-3.5 text-muted-foreground" aria-label="Со ссылкой" />
                  ) : null}
                  {post.isPinned ? (
                    <Badge variant="secondary" className="gap-1">
                      <Pin aria-hidden />
                      Закреплён
                    </Badge>
                  ) : null}
                  {post.isLocked ? (
                    <Badge variant="outline" className="gap-1">
                      <Lock aria-hidden />
                      Комм. закрыты
                    </Badge>
                  ) : null}
                  {post.pendingReports > 0 ? (
                    <Badge variant="destructive">Жалоб: {post.pendingReports}</Badge>
                  ) : null}
                  {post.deletion ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span>
                          <DeletedBadge />
                        </span>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        {post.deletion.reason ?? "Без причины"} · {post.deletion.by ?? "—"} ·{" "}
                        {formatDateTime(post.deletion.deletedAt)}
                      </TooltipContent>
                    </Tooltip>
                  ) : null}
                </div>
              </div>
            );
          },
        }),
        helper.display({
          id: "board",
          header: "Ветка",
          cell: ({ row }) => (
            <span
              className={row.original.board.isDeleted ? "text-muted-foreground line-through" : ""}
            >
              {row.original.board.title}
            </span>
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
        helper.accessor("score", {
          header: "Рейтинг",
          enableSorting: true,
          meta: { className: "text-right tabular-nums", headerClassName: "text-right" },
        }),
        helper.accessor("commentCount", {
          header: "Комм.",
          enableSorting: true,
          meta: { className: "text-right tabular-nums", headerClassName: "text-right" },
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
            const post = row.original;
            return (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Действия с постом #${post.id}`}
                  >
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuItem asChild>
                    <Link href={post.url} target="_blank">
                      <ExternalLink />
                      Открыть на сайте
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={`/admin/comments?post=${post.id}&status=all`}>
                      <MessageSquare />
                      Комментарии поста
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={authorFilterHref("/admin/posts", post.anonId, post.ipHash)}>
                      <UserSearch />
                      Все посты автора
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() =>
                      run(() => pinPostsAction({ ids: [post.id], value: !post.isPinned }))
                    }
                  >
                    {post.isPinned ? <PinOff /> : <Pin />}
                    {post.isPinned ? "Открепить" : "Закрепить"}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() =>
                      run(() => lockPostsAction({ ids: [post.id], value: !post.isLocked }))
                    }
                  >
                    {post.isLocked ? <LockOpen /> : <Lock />}
                    {post.isLocked ? "Открыть комментарии" : "Закрыть комментарии"}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setDialog({ kind: "move", ids: [post.id] })}>
                    <FolderInput />
                    Перенести в другую ветку
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {post.deletion ? (
                    <DropdownMenuItem
                      onSelect={() => run(() => restorePostsAction({ ids: [post.id] }))}
                    >
                      <ArchiveRestore />
                      Восстановить
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => setDialog({ kind: "delete", ids: [post.id] })}
                    >
                      <Trash2 />
                      Удалить
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => setDialog({ kind: "ban", post })}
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
        <SearchFilter placeholder="Поиск по заголовку и тексту" />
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
      </FilterBar>

      <DataTable
        caption="Посты"
        columns={columns}
        data={data.rows}
        sort={sort}
        selectable
        emptyTitle="Постов не найдено"
        rowClassName={(post) => (post.deletion ? "opacity-60" : undefined)}
        bulkActions={(selected, clear) => {
          const ids = selected.map((post) => post.id);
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
                onClick={async () => (await run(() => restorePostsAction({ ids }))) && clear()}
              >
                <ArchiveRestore />
                Восстановить
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => run(() => pinPostsAction({ ids, value: true }))}
              >
                <Pin />
                Закрепить
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => run(() => pinPostsAction({ ids, value: false }))}
              >
                <PinOff />
                Открепить
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => run(() => lockPostsAction({ ids, value: true }))}
              >
                <Lock />
                Закрыть комм.
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => run(() => lockPostsAction({ ids, value: false }))}
              >
                <LockOpen />
                Открыть комм.
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDialog({ kind: "move", ids, onDone: clear })}
              >
                <FolderInput />
                Перенести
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
            ? `Удалить посты (${dialog.ids.length})`
            : "Удалить пост"
        }
        onConfirm={async (reason) => {
          if (dialog?.kind !== "delete") return false;
          const ok = await run(() => deletePostsAction({ ids: dialog.ids, reason }));
          if (ok) dialog.onDone?.();
          return ok;
        }}
      />
      <MoveDialog
        open={dialog?.kind === "move"}
        onOpenChange={(open) => !open && setDialog(null)}
        title={
          dialog?.kind === "move" && dialog.ids.length > 1
            ? `Перенести посты (${dialog.ids.length})`
            : "Перенести пост"
        }
        boards={moveTargets}
        onConfirm={async (boardId) => {
          if (dialog?.kind !== "move") return false;
          const ok = await run(() => movePostsAction({ ids: dialog.ids, boardId }));
          if (ok) dialog.onDone?.();
          return ok;
        }}
      />
      <BanDialog
        open={dialog?.kind === "ban"}
        onOpenChange={(open) => !open && setDialog(null)}
        title="Забанить автора поста"
        allowDelete={dialog?.kind === "ban" && !dialog.post.deletion}
        onConfirm={async (result) => {
          if (dialog?.kind !== "ban") return false;
          return run(() =>
            banAuthorAction({ targetType: "POST", targetId: dialog.post.id, ...result }),
          );
        }}
      />
    </>
  );
}
