"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Link2, Send, Type, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { BanNotice } from "@/components/forms/ban-notice";
import { Honeypot } from "@/components/forms/honeypot";
import { MarkdownEditor } from "@/components/forms/markdown-editor";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useRememberedName } from "@/hooks/use-remembered-name";
import type { BanNotice as BanNoticeData } from "@/lib/action-result";
import { NETWORK_ERROR } from "@/lib/client-feedback";
import { ALLOWED_IMAGE_MIME_TYPES, LIMITS } from "@/lib/constants";
import {
  ATTACHMENT_KINDS,
  makeCreatePostSchema,
  type AttachmentKind,
  type CreatePostInput,
} from "@/lib/validation/public";
import { createPost } from "@/server/actions/posts";

type PostFormProps = {
  boardSlug: string;
  boardTitle: string;
  maxImageBytes: number;
  initialBan: BanNoticeData | null;
};

const FIELDS = ["title", "body", "linkUrl", "image", "authorName"] as const;

export function PostForm({ boardSlug, boardTitle, maxImageBytes, initialBan }: PostFormProps) {
  const router = useRouter();
  const { read, remember } = useRememberedName();
  const [ban, setBan] = useState<BanNoticeData | null>(initialBan);
  const schema = useMemo(() => makeCreatePostSchema(maxImageBytes), [maxImageBytes]);

  const form = useForm<CreatePostInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      boardSlug,
      title: "",
      body: "",
      attachment: "none",
      linkUrl: "",
      image: undefined,
      authorName: "",
      website: "",
    },
  });

  useEffect(() => {
    const saved = read();
    if (saved) form.setValue("authorName", saved);
  }, [form, read]);

  const attachment = useWatch({ control: form.control, name: "attachment" });

  async function onSubmit(values: CreatePostInput) {
    const formData = new FormData();
    formData.set("boardSlug", values.boardSlug);
    formData.set("title", values.title);
    formData.set("body", values.body);
    formData.set("attachment", values.attachment);
    formData.set("authorName", values.authorName ?? "");
    formData.set("website", values.website ?? "");
    if (values.attachment === "link") formData.set("linkUrl", values.linkUrl ?? "");
    if (values.attachment === "image" && values.image) formData.set("image", values.image);

    try {
      const result = await createPost(formData);
      if (!result.ok) {
        if (result.ban) {
          setBan(result.ban);
          return;
        }
        for (const field of FIELDS) {
          const message = result.fieldErrors?.[field]?.[0];
          if (message) form.setError(field, { message });
        }
        form.setError("root", { message: result.error });
        return;
      }
      remember(values.authorName);
      toast.success("Пост опубликован");
      router.push(result.data.url);
    } catch {
      form.setError("root", { message: NETWORK_ERROR });
    }
  }

  const { isSubmitting, errors } = form.formState;

  if (ban) return <BanNotice ban={ban} />;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="relative" noValidate>
      <Honeypot registration={form.register("website")} />
      <FieldGroup>
        <Field data-invalid={!!errors.title}>
          <FieldLabel htmlFor="post-title">Заголовок</FieldLabel>
          <Input
            id="post-title"
            placeholder="О чём хотите поговорить?"
            maxLength={LIMITS.postTitle.max}
            aria-invalid={!!errors.title}
            autoFocus
            {...form.register("title")}
          />
          <FieldError errors={[errors.title]} />
        </Field>

        <Controller
          control={form.control}
          name="body"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="post-body">
                Текст <span className="font-normal text-muted-foreground">(необязательно)</span>
              </FieldLabel>
              <MarkdownEditor
                id="post-body"
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                maxLength={LIMITS.postBody}
                invalid={fieldState.invalid}
                rows={8}
                placeholder="Подробности, мысли, вопрос…"
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />

        <Controller
          control={form.control}
          name="attachment"
          render={({ field }) => (
            <Field>
              <FieldLabel>Вложение</FieldLabel>
              <ToggleGroup
                type="single"
                variant="outline"
                value={field.value}
                onValueChange={(value) => {
                  if ((ATTACHMENT_KINDS as readonly string[]).includes(value)) {
                    field.onChange(value as AttachmentKind);
                    form.clearErrors(["image", "linkUrl"]);
                  }
                }}
                className="flex-wrap"
                aria-label="Тип вложения"
              >
                <ToggleGroupItem value="none">
                  <Type />
                  Только текст
                </ToggleGroupItem>
                <ToggleGroupItem value="image">
                  <ImagePlus />
                  Картинка
                </ToggleGroupItem>
                <ToggleGroupItem value="link">
                  <Link2 />
                  Ссылка
                </ToggleGroupItem>
              </ToggleGroup>
              <FieldDescription>
                К посту можно прикрепить картинку или ссылку — что-то одно.
              </FieldDescription>
            </Field>
          )}
        />

        {attachment === "image" ? (
          <Controller
            control={form.control}
            name="image"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="post-image">Картинка</FieldLabel>
                <ImagePicker
                  id="post-image"
                  file={field.value}
                  onChange={(file) => {
                    field.onChange(file);
                    void form.trigger("image");
                  }}
                  maxImageBytes={maxImageBytes}
                  invalid={fieldState.invalid}
                />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
        ) : null}

        {attachment === "link" ? (
          <Field data-invalid={!!errors.linkUrl}>
            <FieldLabel htmlFor="post-link">Ссылка</FieldLabel>
            <Input
              id="post-link"
              type="url"
              inputMode="url"
              placeholder="https://example.com/статья"
              maxLength={LIMITS.linkUrl}
              aria-invalid={!!errors.linkUrl}
              {...form.register("linkUrl")}
            />
            <FieldError errors={[errors.linkUrl]} />
          </Field>
        ) : null}

        <Field data-invalid={!!errors.authorName} className="sm:max-w-xs">
          <FieldLabel htmlFor="post-name">
            Имя <span className="font-normal text-muted-foreground">(необязательно)</span>
          </FieldLabel>
          <Input
            id="post-name"
            placeholder="Аноним"
            maxLength={LIMITS.authorName}
            autoComplete="nickname"
            aria-invalid={!!errors.authorName}
            {...form.register("authorName")}
          />
          <FieldError errors={[errors.authorName]} />
        </Field>

        {errors.root ? <FieldError>{errors.root.message}</FieldError> : null}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
          <p className="mr-auto text-xs text-muted-foreground">
            Публикуется в ветку «{boardTitle}». Публиковать можно раз в минуту.
          </p>
          <Button type="button" variant="ghost" onClick={() => router.back()}>
            Отмена
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Spinner /> : <Send />}
            Опубликовать
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

function ImagePicker({
  id,
  file,
  onChange,
  maxImageBytes,
  invalid,
}: {
  id: string;
  file: File | undefined;
  onChange: (file: File | undefined) => void;
  maxImageBytes: number;
  invalid: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const maxMb = Math.round((maxImageBytes / 1024 / 1024) * 10) / 10;

  return (
    <div>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={ALLOWED_IMAGE_MIME_TYPES.join(",")}
        className="sr-only"
        aria-invalid={invalid}
        onChange={(event) => onChange(event.target.files?.[0] ?? undefined)}
      />
      {file && previewUrl ? (
        <div className="relative w-fit max-w-full overflow-hidden rounded-xl border border-border bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element -- локальное превью из blob: URL */}
          <img
            src={previewUrl}
            alt="Превью выбранной картинки"
            className="max-h-72 w-auto object-contain"
          />
          <div className="flex items-center justify-between gap-3 border-t border-border bg-background/70 px-3 py-2 text-xs">
            <span className="truncate">
              {file.name} · {(file.size / 1024 / 1024).toFixed(2)} МБ
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Убрать картинку"
              onClick={() => {
                if (inputRef.current) inputRef.current.value = "";
                onChange(undefined);
              }}
            >
              <X />
            </Button>
          </div>
        </div>
      ) : (
        <label
          htmlFor={id}
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-input px-4 py-8 text-center text-sm text-muted-foreground transition-colors hover:border-ring hover:text-foreground"
        >
          <ImagePlus className="size-6" aria-hidden />
          <span>Нажмите, чтобы выбрать файл</span>
          <span className="text-xs">JPEG, PNG, WebP или GIF · до {maxMb} МБ</span>
        </label>
      )}
    </div>
  );
}
