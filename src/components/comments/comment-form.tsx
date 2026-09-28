"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { BanNotice } from "@/components/forms/ban-notice";
import { Honeypot } from "@/components/forms/honeypot";
import { MarkdownEditor } from "@/components/forms/markdown-editor";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useRememberedName } from "@/hooks/use-remembered-name";
import type { BanNotice as BanNoticeData } from "@/lib/action-result";
import { NETWORK_ERROR } from "@/lib/client-feedback";
import { LIMITS } from "@/lib/constants";
import { createCommentSchema, type CreateCommentInput } from "@/lib/validation/public";
import { createComment } from "@/server/actions/comments";

type CommentFormProps = {
  postId: number;
  parentId?: number | null;
  /** Если ответ окажется глубже видимого уровня — после отправки открыть ветку. */
  threadUrlAfterReply?: string;
  onDone?: () => void;
  onCancel?: () => void;
  autoFocus?: boolean;
  initialBan?: BanNoticeData | null;
};

export function CommentForm({
  postId,
  parentId = null,
  threadUrlAfterReply,
  onDone,
  onCancel,
  autoFocus,
  initialBan = null,
}: CommentFormProps) {
  const router = useRouter();
  const { read, remember } = useRememberedName();
  const [ban, setBan] = useState<BanNoticeData | null>(initialBan);
  const idPrefix = `comment-form-${parentId ?? "root"}`;

  const form = useForm<CreateCommentInput>({
    resolver: zodResolver(createCommentSchema),
    defaultValues: { postId, parentId, body: "", authorName: "", website: "" },
  });

  useEffect(() => {
    const saved = read();
    if (saved) form.setValue("authorName", saved);
  }, [form, read]);

  async function onSubmit(values: CreateCommentInput) {
    try {
      const result = await createComment(values);
      if (!result.ok) {
        if (result.ban) {
          setBan(result.ban);
          return;
        }
        for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (messages?.[0] && (field === "body" || field === "authorName")) {
            form.setError(field, { message: messages[0] });
          }
        }
        form.setError("root", { message: result.error });
        return;
      }
      remember(values.authorName);
      form.reset({ ...values, body: "" });
      toast.success(parentId ? "Ответ опубликован" : "Комментарий опубликован");
      onDone?.();
      if (threadUrlAfterReply) {
        router.push(`${threadUrlAfterReply}#comment-${result.data.id}`);
      }
    } catch {
      form.setError("root", { message: NETWORK_ERROR });
    }
  }

  const { isSubmitting, errors } = form.formState;

  if (ban) return <BanNotice ban={ban} />;

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="relative flex flex-col gap-3"
      noValidate
    >
      <Honeypot registration={form.register("website")} />
      <Controller
        control={form.control}
        name="body"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={`${idPrefix}-body`} className="sr-only">
              {parentId ? "Ваш ответ" : "Ваш комментарий"}
            </FieldLabel>
            <MarkdownEditor
              id={`${idPrefix}-body`}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              maxLength={LIMITS.commentBody}
              invalid={fieldState.invalid}
              rows={parentId ? 3 : 4}
              autoFocus={autoFocus}
              placeholder={parentId ? "Ваш ответ…" : "Что думаете?"}
            />
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />
      <div className="flex flex-wrap items-start gap-2">
        <Field data-invalid={!!errors.authorName} className="w-full sm:w-56">
          <FieldLabel htmlFor={`${idPrefix}-name`} className="sr-only">
            Имя
          </FieldLabel>
          <Input
            id={`${idPrefix}-name`}
            placeholder="Имя (необязательно)"
            maxLength={LIMITS.authorName}
            autoComplete="nickname"
            aria-invalid={!!errors.authorName}
            {...form.register("authorName")}
          />
          <FieldError errors={[errors.authorName]} />
        </Field>
        <div className="ml-auto flex gap-2">
          {onCancel ? (
            <Button type="button" variant="ghost" onClick={onCancel}>
              Отмена
            </Button>
          ) : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Spinner /> : <Send />}
            {parentId ? "Ответить" : "Отправить"}
          </Button>
        </div>
      </div>
      {errors.root ? <FieldError>{errors.root.message}</FieldError> : null}
    </form>
  );
}
