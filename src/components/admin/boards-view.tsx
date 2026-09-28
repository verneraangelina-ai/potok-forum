"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Lock,
  LockOpen,
  MoreHorizontal,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";

import {
  createAdminColumnHelper,
  DataTable,
  type DataTableColumns,
} from "@/components/admin/data-table";
import { DeletedBadge } from "@/components/admin/status-badges";
import { MarkdownEditor } from "@/components/forms/markdown-editor";
import { DeleteDialog } from "@/components/moderation/moderation-dialogs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useActionRunner } from "@/hooks/use-action-runner";
import type { AdminBoardRow } from "@/lib/admin-types";
import { LIMITS } from "@/lib/constants";
import { formatCount, formatDateTime, POST_FORMS } from "@/lib/format";
import { boardFormSchema, type BoardFormInput } from "@/lib/validation/admin";
import {
  createBoardAction,
  deleteBoardAction,
  lockBoardAction,
  reorderBoardsAction,
  restoreBoardAction,
  updateBoardAction,
} from "@/server/actions/admin/management";

type EditorState = { mode: "create" } | { mode: "edit"; board: AdminBoardRow } | null;

const helper = createAdminColumnHelper<AdminBoardRow>();

export function BoardsView({ boards }: { boards: AdminBoardRow[] }) {
  const [order, setOrder] = useState(boards);
  const [editor, setEditor] = useState<EditorState>(null);
  const [toDelete, setToDelete] = useState<AdminBoardRow | null>(null);
  const { run, pending } = useActionRunner();

  const orderChanged = order.some((board, index) => board.id !== boards[index]?.id);

  const columns = useMemo<DataTableColumns<AdminBoardRow>>(() => {
    const move = (id: number, delta: -1 | 1) =>
      setOrder((current) => {
        const index = current.findIndex((board) => board.id === id);
        const target = index + delta;
        if (index < 0 || target < 0 || target >= current.length) return current;
        const next = [...current];
        [next[index], next[target]] = [next[target], next[index]];
        return next;
      });

    return helper.columns([
      helper.display({
        id: "order",
        header: "Порядок",
        meta: { className: "w-20" },
        cell: ({ row, table }) => {
          const index = row.index;
          const last = table.getRowModel().rows.length - 1;
          return (
            <div className="flex gap-0.5">
              <Button
                variant="ghost"
                size="icon-xs"
                disabled={index === 0}
                onClick={() => move(row.original.id, -1)}
                aria-label={`Поднять «${row.original.title}»`}
              >
                <ArrowUp />
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                disabled={index === last}
                onClick={() => move(row.original.id, 1)}
                aria-label={`Опустить «${row.original.title}»`}
              >
                <ArrowDown />
              </Button>
            </div>
          );
        },
      }),
      helper.display({
        id: "board",
        header: "Ветка",
        meta: { className: "min-w-56 max-w-md whitespace-normal" },
        cell: ({ row }) => {
          const board = row.original;
          return (
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-medium">{board.title}</span>
                <span className="font-mono text-xs text-muted-foreground">/b/{board.slug}</span>
                {board.isLocked ? (
                  <Badge variant="outline" className="gap-1">
                    <Lock aria-hidden />
                    Только чтение
                  </Badge>
                ) : null}
                {board.deletion ? <DeletedBadge /> : null}
              </div>
              {board.description ? (
                <p className="line-clamp-2 text-xs text-muted-foreground">{board.description}</p>
              ) : null}
              {board.deletion ? (
                <p className="text-xs text-muted-foreground">
                  {board.deletion.reason ?? "Без причины"} · {board.deletion.by ?? "—"} ·{" "}
                  {formatDateTime(board.deletion.deletedAt)}
                </p>
              ) : null}
            </div>
          );
        },
      }),
      helper.accessor("postCount", {
        header: "Посты",
        meta: { className: "tabular-nums" },
        cell: ({ getValue }) => formatCount(getValue(), POST_FORMS),
      }),
      helper.display({
        id: "actions",
        header: () => <span className="sr-only">Действия</span>,
        meta: { className: "w-10" },
        cell: ({ row }) => {
          const board = row.original;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Действия с веткой ${board.title}`}
                >
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {!board.deletion ? (
                  <DropdownMenuItem asChild>
                    <Link href={`/b/${board.slug}`} target="_blank">
                      <ExternalLink />
                      Открыть на сайте
                    </Link>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem onSelect={() => setEditor({ mode: "edit", board })}>
                  <Pencil />
                  Редактировать
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() =>
                    run(() => lockBoardAction({ id: board.id, value: !board.isLocked }))
                  }
                >
                  {board.isLocked ? <LockOpen /> : <Lock />}
                  {board.isLocked ? "Открыть для записи" : "Закрыть на запись"}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {board.deletion ? (
                  <DropdownMenuItem
                    onSelect={() => run(() => restoreBoardAction({ id: board.id }))}
                  >
                    <ArchiveRestore />
                    Восстановить с постами
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem variant="destructive" onSelect={() => setToDelete(board)}>
                    <Trash2 />
                    Удалить
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      }),
    ]);
  }, [run]);

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Button onClick={() => setEditor({ mode: "create" })}>
          <Plus />
          Новая ветка
        </Button>
        {orderChanged ? (
          <>
            <Button
              variant="outline"
              disabled={pending}
              onClick={() =>
                run(() => reorderBoardsAction({ ids: order.map((board) => board.id) }))
              }
            >
              {pending ? <Spinner /> : <Save />}
              Сохранить порядок
            </Button>
            <Button variant="ghost" onClick={() => setOrder(boards)}>
              Отменить
            </Button>
          </>
        ) : null}
      </div>

      <DataTable
        caption="Ветки"
        columns={columns}
        data={order}
        emptyTitle="Веток пока нет"
        emptyDescription="Создайте первую ветку, чтобы посетители могли писать."
        rowClassName={(board) => (board.deletion ? "opacity-60" : undefined)}
      />

      <Dialog open={editor !== null} onOpenChange={(open) => !open && setEditor(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editor?.mode === "edit" ? "Редактировать ветку" : "Новая ветка"}
            </DialogTitle>
            <DialogDescription>
              Адрес ветки — латиница, цифры и дефис. Правила поддерживают Markdown.
            </DialogDescription>
          </DialogHeader>
          {editor ? (
            <BoardForm
              key={editor.mode === "edit" ? editor.board.id : "new"}
              board={editor.mode === "edit" ? editor.board : null}
              onDone={() => setEditor(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <DeleteDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={`Удалить ветку «${toDelete?.title ?? ""}»?`}
        description="Ветка и все её посты исчезнут с сайта. Восстановление вернёт всё обратно."
        onConfirm={async (reason) => {
          if (!toDelete) return false;
          return run(() => deleteBoardAction({ id: toDelete.id, reason }));
        }}
      />
    </>
  );
}

function BoardForm({ board, onDone }: { board: AdminBoardRow | null; onDone: () => void }) {
  const { run } = useActionRunner();
  const form = useForm<BoardFormInput>({
    resolver: zodResolver(boardFormSchema),
    defaultValues: {
      slug: board?.slug ?? "",
      title: board?.title ?? "",
      description: board?.description ?? "",
      rules: board?.rules ?? "",
      isLocked: board?.isLocked ?? false,
    },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: BoardFormInput) {
    const ok = await run(() =>
      board ? updateBoardAction({ ...values, id: board.id }) : createBoardAction(values),
    );
    if (ok) onDone();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={!!errors.title}>
            <FieldLabel htmlFor="board-title">Название</FieldLabel>
            <Input id="board-title" maxLength={LIMITS.boardTitle.max} {...form.register("title")} />
            <FieldError errors={[errors.title]} />
          </Field>
          <Field data-invalid={!!errors.slug}>
            <FieldLabel htmlFor="board-slug">Адрес</FieldLabel>
            <Input
              id="board-slug"
              className="font-mono"
              placeholder="tech"
              maxLength={LIMITS.boardSlug.max}
              {...form.register("slug")}
            />
            <FieldDescription>/b/адрес — 2–32 символа</FieldDescription>
            <FieldError errors={[errors.slug]} />
          </Field>
        </div>
        <Field data-invalid={!!errors.description}>
          <FieldLabel htmlFor="board-description">Описание</FieldLabel>
          <Textarea
            id="board-description"
            rows={2}
            maxLength={LIMITS.boardDescription}
            {...form.register("description")}
          />
          <FieldError errors={[errors.description]} />
        </Field>
        <Controller
          control={form.control}
          name="rules"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="board-rules">Правила</FieldLabel>
              <MarkdownEditor
                id="board-rules"
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                maxLength={LIMITS.boardRules}
                invalid={fieldState.invalid}
                rows={5}
                placeholder="1. Будьте вежливы…"
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="isLocked"
          render={({ field }) => (
            <Field orientation="horizontal">
              <Switch id="board-locked" checked={field.value} onCheckedChange={field.onChange} />
              <FieldLabel htmlFor="board-locked" className="font-normal">
                Только чтение — новые посты и комментарии запрещены
              </FieldLabel>
            </Field>
          )}
        />
      </FieldGroup>
      <DialogFooter className="mt-6">
        <Button type="button" variant="ghost" onClick={onDone}>
          Отмена
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Spinner /> : <Save />}
          {board ? "Сохранить" : "Создать"}
        </Button>
      </DialogFooter>
    </form>
  );
}
