"use client";

import { Ban, FolderInput, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";

import {
  CUSTOM_REASON,
  initialReason,
  ReasonField,
  resolveReason,
  type ReasonValue,
} from "@/components/moderation/reason-field";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import type { BoardOption } from "@/lib/admin-types";
import { BAN_DURATIONS, type BanDuration } from "@/lib/constants";

function validateReason(value: ReasonValue): string | undefined {
  const reason = resolveReason(value);
  if (reason.length < 2) {
    return value.preset === CUSTOM_REASON ? "Опишите причину (от 2 символов)" : "Выберите причину";
  }
  return undefined;
}

type BaseDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
};

/* ------------------------------------------------------------------ */

export function DeleteDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Удалить",
  onConfirm,
}: BaseDialogProps & {
  confirmLabel?: string;
  onConfirm: (reason: string) => Promise<boolean>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {description ?? "Удаление мягкое: объект можно восстановить из админки."}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <DeleteForm
            confirmLabel={confirmLabel}
            onConfirm={onConfirm}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function DeleteForm({
  confirmLabel,
  onConfirm,
  onDone,
}: {
  confirmLabel: string;
  onConfirm: (reason: string) => Promise<boolean>;
  onDone: () => void;
}) {
  const [reason, setReason] = useState<ReasonValue>(initialReason);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const problem = validateReason(reason);
    setError(problem);
    if (problem) return;
    setPending(true);
    const ok = await onConfirm(resolveReason(reason));
    setPending(false);
    if (ok) onDone();
  }

  return (
    <form onSubmit={submit}>
      <ReasonField id="delete-reason" value={reason} onChange={setReason} error={error} />
      <DialogFooter className="mt-6">
        <Button type="button" variant="ghost" onClick={onDone}>
          Отмена
        </Button>
        <Button type="submit" variant="destructive" disabled={pending}>
          {pending ? <Spinner /> : <Trash2 />}
          {confirmLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

/* ------------------------------------------------------------------ */

export type BanDialogResult = { reason: string; duration: BanDuration; deleteContent: boolean };

export function BanDialog({
  open,
  onOpenChange,
  title,
  description,
  allowDelete = true,
  deleteByDefault = false,
  confirmLabel = "Забанить",
  onConfirm,
}: BaseDialogProps & {
  allowDelete?: boolean;
  deleteByDefault?: boolean;
  confirmLabel?: string;
  onConfirm: (result: BanDialogResult) => Promise<boolean>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {description ??
              "Бан действует по anonId и хешу IP автора: он не сможет писать, голосовать и жаловаться."}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <BanForm
            allowDelete={allowDelete}
            deleteByDefault={deleteByDefault}
            confirmLabel={confirmLabel}
            onConfirm={onConfirm}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function BanDurationSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: BanDuration;
  onChange: (value: BanDuration) => void;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>Срок</FieldLabel>
      <Select
        value={value}
        onValueChange={(next) => {
          const found = BAN_DURATIONS.find((duration) => duration.value === next);
          if (found) onChange(found.value);
        }}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {BAN_DURATIONS.map((duration) => (
            <SelectItem key={duration.value} value={duration.value}>
              {duration.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

function BanForm({
  allowDelete,
  deleteByDefault,
  confirmLabel,
  onConfirm,
  onDone,
}: {
  allowDelete: boolean;
  deleteByDefault: boolean;
  confirmLabel: string;
  onConfirm: (result: BanDialogResult) => Promise<boolean>;
  onDone: () => void;
}) {
  const [reason, setReason] = useState<ReasonValue>(initialReason);
  const [duration, setDuration] = useState<BanDuration>("1d");
  const [deleteContent, setDeleteContent] = useState(deleteByDefault);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const problem = validateReason(reason);
    setError(problem);
    if (problem) return;
    setPending(true);
    const ok = await onConfirm({ reason: resolveReason(reason), duration, deleteContent });
    setPending(false);
    if (ok) onDone();
  }

  return (
    <form onSubmit={submit}>
      <FieldGroup className="gap-5">
        <BanDurationSelect id="ban-duration" value={duration} onChange={setDuration} />
        <ReasonField id="ban-reason" value={reason} onChange={setReason} error={error} />
        {allowDelete ? (
          <Field orientation="horizontal">
            <Checkbox
              id="ban-delete-content"
              checked={deleteContent}
              onCheckedChange={(value) => setDeleteContent(value === true)}
            />
            <FieldLabel htmlFor="ban-delete-content" className="font-normal">
              Заодно удалить этот пост или комментарий
            </FieldLabel>
          </Field>
        ) : null}
      </FieldGroup>
      <DialogFooter className="mt-6">
        <Button type="button" variant="ghost" onClick={onDone}>
          Отмена
        </Button>
        <Button type="submit" variant="destructive" disabled={pending}>
          {pending ? <Spinner /> : <Ban />}
          {confirmLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

/* ------------------------------------------------------------------ */

export function MoveDialog({
  open,
  onOpenChange,
  title,
  boards,
  onConfirm,
}: BaseDialogProps & {
  boards: BoardOption[];
  onConfirm: (boardId: number) => Promise<boolean>;
}) {
  const [boardId, setBoardId] = useState<string>("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!boardId) return;
    setPending(true);
    const ok = await onConfirm(Number(boardId));
    setPending(false);
    if (ok) {
      setBoardId("");
      onOpenChange(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Пост сохранит комментарии и голоса, изменится только ветка.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit}>
          <Field>
            <FieldLabel htmlFor="move-board">Новая ветка</FieldLabel>
            <Select value={boardId} onValueChange={setBoardId}>
              <SelectTrigger id="move-board" className="w-full">
                <SelectValue placeholder="Выберите ветку" />
              </SelectTrigger>
              <SelectContent>
                {boards.map((board) => (
                  <SelectItem key={board.id} value={String(board.id)}>
                    {board.title} · /b/{board.slug}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <DialogFooter className="mt-6">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Отмена
            </Button>
            <Button type="submit" disabled={!boardId || pending}>
              {pending ? <Spinner /> : <FolderInput />}
              Перенести
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  destructive = false,
  onConfirm,
}: BaseDialogProps & {
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<boolean>;
}) {
  const [pending, setPending] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description ? <AlertDialogDescription>{description}</AlertDialogDescription> : null}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Отмена</AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? "destructive" : "default"}
            disabled={pending}
            onClick={async (event) => {
              event.preventDefault();
              setPending(true);
              const ok = await onConfirm();
              setPending(false);
              if (ok) onOpenChange(false);
            }}
          >
            {pending ? <Spinner /> : null}
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
