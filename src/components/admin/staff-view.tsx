"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  KeyRound,
  MoreHorizontal,
  Power,
  PowerOff,
  RefreshCw,
  Shield,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  Controller,
  useForm,
  type FieldError as FieldErrorType,
  type UseFormRegisterReturn,
} from "react-hook-form";

import {
  createAdminColumnHelper,
  DataTable,
  type DataTableColumns,
} from "@/components/admin/data-table";
import { DateTime, RelativeTime } from "@/components/date-time";
import { ConfirmDialog } from "@/components/moderation/moderation-dialogs";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { StaffRole } from "@/generated/prisma/enums";
import { useActionRunner } from "@/hooks/use-action-runner";
import type { AdminStaffRow } from "@/lib/admin-types";
import { LIMITS, ROLE_LABELS } from "@/lib/constants";
import {
  createStaffSchema,
  staffPasswordSchema,
  type CreateStaffInput,
  type StaffPasswordInput,
} from "@/lib/validation/admin";
import {
  changeStaffRoleAction,
  createStaffAction,
  resetStaffPasswordAction,
  setStaffActiveAction,
} from "@/server/actions/admin/management";

/** Случайный пароль из криптографически стойкого генератора браузера. */
function generatePassword(length = 16): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789-_";
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

type DialogState =
  | { kind: "create" }
  | { kind: "password"; user: AdminStaffRow }
  | { kind: "active"; user: AdminStaffRow }
  | null;

const helper = createAdminColumnHelper<AdminStaffRow>();

export function StaffView({ staff }: { staff: AdminStaffRow[] }) {
  const [dialog, setDialog] = useState<DialogState>(null);
  const { run } = useActionRunner();

  const columns = useMemo<DataTableColumns<AdminStaffRow>>(
    () =>
      helper.columns([
        helper.display({
          id: "user",
          header: "Сотрудник",
          cell: ({ row }) => (
            <div className="flex items-center gap-2">
              <span className="font-medium">{row.original.username}</span>
              {row.original.isSelf ? <Badge variant="outline">это вы</Badge> : null}
            </div>
          ),
        }),
        helper.display({
          id: "role",
          header: "Роль",
          cell: ({ row }) => (
            <Badge
              variant={row.original.role === "ADMIN" ? "default" : "secondary"}
              className="gap-1"
            >
              {row.original.role === "ADMIN" ? <ShieldCheck aria-hidden /> : <Shield aria-hidden />}
              {ROLE_LABELS[row.original.role]}
            </Badge>
          ),
        }),
        helper.display({
          id: "status",
          header: "Статус",
          cell: ({ row }) =>
            row.original.isActive ? (
              <Badge variant="outline" className="border-success/40 text-success">
                Активен
              </Badge>
            ) : (
              <Badge variant="outline" className="text-muted-foreground">
                Деактивирован
              </Badge>
            ),
        }),
        helper.display({
          id: "lastLogin",
          header: "Последний вход",
          cell: ({ row }) =>
            row.original.lastLoginAt ? (
              <RelativeTime date={row.original.lastLoginAt} className="text-muted-foreground" />
            ) : (
              <span className="text-muted-foreground">не входил</span>
            ),
        }),
        helper.display({
          id: "created",
          header: "Создан",
          cell: ({ row }) => (
            <DateTime date={row.original.createdAt} className="text-muted-foreground" />
          ),
        }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">Действия</span>,
          meta: { className: "w-10" },
          cell: ({ row }) => {
            const user = row.original;
            return (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`Действия с ${user.username}`}>
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  {Object.values(StaffRole).map((role) => (
                    <DropdownMenuItem
                      key={role}
                      disabled={user.isSelf || user.role === role}
                      onSelect={() => run(() => changeStaffRoleAction({ id: user.id, role }))}
                    >
                      {role === "ADMIN" ? <ShieldCheck /> : <Shield />}
                      Сделать: {ROLE_LABELS[role].toLowerCase()}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => setDialog({ kind: "password", user })}>
                    <KeyRound />
                    Сбросить пароль
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={user.isSelf}
                    variant={user.isActive ? "destructive" : "default"}
                    onSelect={() => setDialog({ kind: "active", user })}
                  >
                    {user.isActive ? <PowerOff /> : <Power />}
                    {user.isActive ? "Деактивировать" : "Активировать"}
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
      <div className="mb-3">
        <Button onClick={() => setDialog({ kind: "create" })}>
          <UserPlus />
          Новый сотрудник
        </Button>
      </div>
      <DataTable
        caption="Сотрудники"
        columns={columns}
        data={staff}
        rowClassName={(user) => (user.isActive ? undefined : "opacity-60")}
      />

      <Dialog open={dialog?.kind === "create"} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Новый сотрудник</DialogTitle>
            <DialogDescription>
              Модератор работает с постами, комментариями, жалобами и банами. Администратор также
              управляет ветками, сотрудниками и видит журнал.
            </DialogDescription>
          </DialogHeader>
          {dialog?.kind === "create" ? <CreateStaffForm onDone={() => setDialog(null)} /> : null}
        </DialogContent>
      </Dialog>

      <Dialog open={dialog?.kind === "password"} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Сброс пароля{dialog?.kind === "password" ? ` — ${dialog.user.username}` : ""}
            </DialogTitle>
            <DialogDescription>
              Все активные сессии сотрудника будут завершены. Передайте новый пароль лично.
            </DialogDescription>
          </DialogHeader>
          {dialog?.kind === "password" ? (
            <PasswordForm userId={dialog.user.id} onDone={() => setDialog(null)} />
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={dialog?.kind === "active"}
        onOpenChange={(open) => !open && setDialog(null)}
        title={
          dialog?.kind === "active"
            ? `${dialog.user.isActive ? "Деактивировать" : "Активировать"} ${dialog.user.username}?`
            : ""
        }
        description={
          dialog?.kind === "active" && dialog.user.isActive
            ? "Сотрудник сразу потеряет доступ к админке. Его действия в журнале сохранятся."
            : "Сотрудник снова сможет войти со своим паролем."
        }
        confirmLabel={
          dialog?.kind === "active" && dialog.user.isActive ? "Деактивировать" : "Активировать"
        }
        destructive={dialog?.kind === "active" && dialog.user.isActive}
        onConfirm={async () => {
          if (dialog?.kind !== "active") return false;
          return run(() =>
            setStaffActiveAction({ id: dialog.user.id, isActive: !dialog.user.isActive }),
          );
        }}
      />
    </>
  );
}

function PasswordInput({
  id,
  registration,
  error,
  onGenerate,
}: {
  id: string;
  registration: UseFormRegisterReturn;
  error?: FieldErrorType;
  onGenerate: () => void;
}) {
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>Пароль</FieldLabel>
      <div className="flex gap-2">
        <Input
          id={id}
          className="font-mono"
          autoComplete="new-password"
          maxLength={LIMITS.password.max}
          {...registration}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Сгенерировать пароль"
          onClick={onGenerate}
        >
          <RefreshCw />
        </Button>
      </div>
      <FieldDescription>Не короче {LIMITS.password.min} символов.</FieldDescription>
      <FieldError errors={[error]} />
    </Field>
  );
}

function CreateStaffForm({ onDone }: { onDone: () => void }) {
  const { run } = useActionRunner();
  const form = useForm<CreateStaffInput>({
    resolver: zodResolver(createStaffSchema),
    defaultValues: { username: "", password: generatePassword(), role: "MODERATOR" },
  });
  const { errors, isSubmitting } = form.formState;

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        if (await run(() => createStaffAction(values))) onDone();
      })}
    >
      <FieldGroup className="gap-5">
        <Field data-invalid={!!errors.username}>
          <FieldLabel htmlFor="staff-username">Логин</FieldLabel>
          <Input
            id="staff-username"
            autoComplete="off"
            maxLength={LIMITS.username.max}
            {...form.register("username")}
          />
          <FieldError errors={[errors.username]} />
        </Field>
        <PasswordInput
          id="staff-password"
          registration={form.register("password")}
          error={errors.password}
          onGenerate={() => form.setValue("password", generatePassword(), { shouldValidate: true })}
        />
        <Controller
          control={form.control}
          name="role"
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="staff-role">Роль</FieldLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="staff-role" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(StaffRole).map((role) => (
                    <SelectItem key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        />
      </FieldGroup>
      <DialogFooter className="mt-6">
        <Button type="button" variant="ghost" onClick={onDone}>
          Отмена
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Spinner /> : <UserPlus />}
          Создать
        </Button>
      </DialogFooter>
    </form>
  );
}

function PasswordForm({ userId, onDone }: { userId: number; onDone: () => void }) {
  const { run } = useActionRunner();
  const form = useForm<StaffPasswordInput>({
    resolver: zodResolver(staffPasswordSchema),
    defaultValues: { id: userId, password: generatePassword() },
  });
  const { isSubmitting, errors } = form.formState;

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        if (await run(() => resetStaffPasswordAction(values))) onDone();
      })}
    >
      <PasswordInput
        id="staff-new-password"
        registration={form.register("password")}
        error={errors.password}
        onGenerate={() => form.setValue("password", generatePassword(), { shouldValidate: true })}
      />
      <DialogFooter className="mt-6">
        <Button type="button" variant="ghost" onClick={onDone}>
          Отмена
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Spinner /> : <KeyRound />}
          Сохранить пароль
        </Button>
      </DialogFooter>
    </form>
  );
}
