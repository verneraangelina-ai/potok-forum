"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Ban, MoreHorizontal, Plus, Undo2, UserSearch } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { authorFilterHref } from "@/components/admin/author-filter-chip";
import {
  createAdminColumnHelper,
  DataTable,
  type DataTableColumns,
} from "@/components/admin/data-table";
import { IdentityCell } from "@/components/admin/identity-cell";
import { BanStateBadge } from "@/components/admin/status-badges";
import {
  FilterBar,
  SearchFilter,
  SegmentFilter,
  TablePagination,
} from "@/components/admin/table-controls";
import { DateTime, RelativeTime } from "@/components/date-time";
import { BanDurationSelect, ConfirmDialog } from "@/components/moderation/moderation-dialogs";
import {
  initialReason,
  ReasonField,
  resolveReason,
  type ReasonValue,
} from "@/components/moderation/reason-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { useActionRunner } from "@/hooks/use-action-runner";
import type { AdminBanRow, Paged } from "@/lib/admin-types";
import { createBanSchema, type CreateBanInput } from "@/lib/validation/admin";
import { createBanAction, revokeBansAction } from "@/server/actions/admin/moderation";

const STATE_OPTIONS = [
  { value: "active", label: "Активные" },
  { value: "expired", label: "Истёкшие" },
  { value: "revoked", label: "Снятые" },
  { value: "all", label: "Все" },
] as const;

const helper = createAdminColumnHelper<AdminBanRow>();

export function BansView({ data }: { data: Paged<AdminBanRow> }) {
  const [revoke, setRevoke] = useState<{ ids: number[]; onDone?: () => void } | null>(null);
  const { run } = useActionRunner();

  const columns = useMemo<DataTableColumns<AdminBanRow>>(
    () =>
      helper.columns([
        helper.display({
          id: "who",
          header: "Кто",
          meta: { className: "min-w-44" },
          cell: ({ row }) => (
            <div className="flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Бан #{row.original.id}</span>
              <IdentityCell anonId={row.original.anonId} ipHash={row.original.ipHash} />
            </div>
          ),
        }),
        helper.accessor("reason", {
          header: "Причина",
          meta: { className: "min-w-48 max-w-sm whitespace-normal" },
        }),
        helper.display({
          id: "expires",
          header: "Срок",
          cell: ({ row }) =>
            row.original.expiresAt ? (
              <span className="text-sm">
                до <DateTime date={row.original.expiresAt} />
              </span>
            ) : (
              <span className="text-sm font-medium">навсегда</span>
            ),
        }),
        helper.display({
          id: "created",
          header: "Выдан",
          cell: ({ row }) => (
            <div className="flex flex-col text-xs text-muted-foreground">
              <span className="text-foreground">{row.original.createdBy}</span>
              <RelativeTime date={row.original.createdAt} />
            </div>
          ),
        }),
        helper.display({
          id: "state",
          header: "Статус",
          cell: ({ row }) => (
            <div className="flex flex-col gap-1">
              <BanStateBadge state={row.original.state} />
              {row.original.revokedAt ? (
                <span className="text-xs text-muted-foreground">
                  <DateTime date={row.original.revokedAt} />
                </span>
              ) : null}
            </div>
          ),
        }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">Действия</span>,
          meta: { className: "w-10" },
          cell: ({ row }) => {
            const ban = row.original;
            return (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`Действия с баном #${ban.id}`}>
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  {ban.anonId || ban.ipHash ? (
                    <DropdownMenuItem asChild>
                      <Link
                        href={authorFilterHref("/admin/posts", ban.anonId ?? "", ban.ipHash ?? "")}
                      >
                        <UserSearch />
                        Посты автора
                      </Link>
                    </DropdownMenuItem>
                  ) : null}
                  {ban.state === "active" ? (
                    <DropdownMenuItem onSelect={() => setRevoke({ ids: [ban.id] })}>
                      <Undo2 />
                      Снять бан
                    </DropdownMenuItem>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            );
          },
        }),
      ]),
    [],
  );

  return (
    <>
      <FilterBar>
        <SearchFilter placeholder="anonId, ipHash или причина" />
        <SegmentFilter param="state" label="Статус" options={STATE_OPTIONS} defaultValue="active" />
      </FilterBar>
      <DataTable
        caption="Баны"
        columns={columns}
        data={data.rows}
        selectable
        emptyTitle="Банов нет"
        emptyDescription="В этом списке пока ничего нет."
        bulkActions={(selected, clear) => {
          const ids = selected.filter((ban) => ban.state === "active").map((ban) => ban.id);
          return (
            <Button
              size="sm"
              variant="outline"
              disabled={ids.length === 0}
              onClick={() => setRevoke({ ids, onDone: clear })}
            >
              <Undo2 />
              Снять баны ({ids.length})
            </Button>
          );
        }}
      />
      <TablePagination page={data.page} pageSize={data.pageSize} total={data.total} />
      <ConfirmDialog
        open={revoke !== null}
        onOpenChange={(open) => !open && setRevoke(null)}
        title={
          revoke && revoke.ids.length > 1 ? `Снять баны (${revoke.ids.length})?` : "Снять бан?"
        }
        description="Пользователь снова сможет писать, голосовать и отправлять жалобы."
        confirmLabel="Снять"
        onConfirm={async () => {
          if (!revoke) return false;
          const ok = await run(() => revokeBansAction({ ids: revoke.ids }));
          if (ok) revoke.onDone?.();
          return ok;
        }}
      />
    </>
  );
}

const MODES = [
  { value: "post", label: "Автор поста" },
  { value: "comment", label: "Автор комментария" },
  { value: "manual", label: "Вручную (anonId / ipHash)" },
] as const;

export function CreateBanButton() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus />
          Создать бан
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Новый бан</DialogTitle>
          <DialogDescription>
            Бан по посту или комментарию блокирует автора сразу по anonId и хешу IP.
          </DialogDescription>
        </DialogHeader>
        {open ? <CreateBanForm onDone={() => setOpen(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function CreateBanForm({ onDone }: { onDone: () => void }) {
  const { run } = useActionRunner();
  const [reason, setReason] = useState<ReasonValue>(initialReason);
  const form = useForm<CreateBanInput>({
    resolver: zodResolver(createBanSchema),
    defaultValues: {
      mode: "post",
      reason: resolveReason(initialReason),
      duration: "1d",
      anonId: "",
      ipHash: "",
    },
  });
  const mode = useWatch({ control: form.control, name: "mode" });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: CreateBanInput) {
    const ok = await run(() => createBanAction(values));
    if (ok) onDone();
  }

  return (
    <form
      onSubmit={(event) => {
        form.setValue("reason", resolveReason(reason));
        return form.handleSubmit(onSubmit)(event);
      }}
    >
      <FieldGroup className="gap-5">
        <Controller
          control={form.control}
          name="mode"
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="ban-mode">Кого банить</FieldLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="ban-mode" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MODES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        />
        {mode === "manual" ? (
          <>
            <Field data-invalid={!!errors.anonId}>
              <FieldLabel htmlFor="ban-anon">anonId</FieldLabel>
              <Input id="ban-anon" className="font-mono" {...form.register("anonId")} />
              <FieldError errors={[errors.anonId]} />
            </Field>
            <Field data-invalid={!!errors.ipHash}>
              <FieldLabel htmlFor="ban-ip">ipHash</FieldLabel>
              <Input id="ban-ip" className="font-mono" {...form.register("ipHash")} />
              <FieldError errors={[errors.ipHash]} />
            </Field>
          </>
        ) : (
          <Field data-invalid={!!errors.targetId}>
            <FieldLabel htmlFor="ban-target">
              Номер {mode === "post" ? "поста" : "комментария"}
            </FieldLabel>
            <Input
              id="ban-target"
              inputMode="numeric"
              placeholder="например, 42"
              {...form.register("targetId", {
                setValueAs: (value: string) => (value === "" ? undefined : Number(value)),
              })}
            />
            <FieldError errors={[errors.targetId]} />
          </Field>
        )}
        <Controller
          control={form.control}
          name="duration"
          render={({ field }) => (
            <BanDurationSelect
              id="ban-create-duration"
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <ReasonField
          id="ban-create-reason"
          value={reason}
          onChange={(value) => {
            setReason(value);
            form.setValue("reason", resolveReason(value), {
              shouldValidate: form.formState.isSubmitted,
            });
          }}
          error={errors.reason?.message}
        />
      </FieldGroup>
      <DialogFooter className="mt-6">
        <Button type="button" variant="ghost" onClick={onDone}>
          Отмена
        </Button>
        <Button type="submit" variant="destructive" disabled={isSubmitting}>
          {isSubmitting ? <Spinner /> : <Ban />}
          Забанить
        </Button>
      </DialogFooter>
    </form>
  );
}
