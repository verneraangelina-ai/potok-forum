import { z } from "zod";

import { ReportReason, ReportTargetType } from "@/generated/prisma/enums";
import { ALLOWED_IMAGE_MIME_TYPES, FEED_SORTS, LIMITS, TOP_PERIODS } from "@/lib/constants";
import {
  authorNameSchema,
  boardSlugSchema,
  cleanText,
  honeypotSchema,
  idSchema,
} from "@/lib/validation/common";

export const ATTACHMENT_KINDS = ["none", "image", "link"] as const;
export type AttachmentKind = (typeof ATTACHMENT_KINDS)[number];

const markdownBody = (max: number, label: string) =>
  z
    .string()
    .transform(cleanText)
    .pipe(
      z
        .string()
        .trim()
        .max(max, `${label} — не длиннее ${max.toLocaleString("ru-RU")} символов`),
    );

/**
 * Схема создания поста. Используется и формой на клиенте, и Server Action.
 * Лимит размера картинки передаётся параметром: он берётся из MAX_UPLOAD_MB на сервере.
 */
export function makeCreatePostSchema(maxImageBytes: number) {
  const maxMb = Math.round((maxImageBytes / 1024 / 1024) * 10) / 10;
  return z
    .object({
      boardSlug: boardSlugSchema,
      title: z
        .string()
        .transform(cleanText)
        .pipe(
          z
            .string()
            .trim()
            .min(LIMITS.postTitle.min, `Заголовок — от ${LIMITS.postTitle.min} символов`)
            .max(LIMITS.postTitle.max, `Заголовок — до ${LIMITS.postTitle.max} символов`),
        ),
      body: markdownBody(LIMITS.postBody, "Текст"),
      attachment: z.enum(ATTACHMENT_KINDS),
      linkUrl: z.string().trim().max(LIMITS.linkUrl, "Слишком длинная ссылка").optional(),
      image: z.instanceof(File).optional(),
      authorName: authorNameSchema,
      website: honeypotSchema,
    })
    .superRefine((data, ctx) => {
      if (data.attachment === "link") {
        const parsed = z.httpUrl().safeParse(data.linkUrl ?? "");
        if (!parsed.success) {
          ctx.addIssue({
            code: "custom",
            path: ["linkUrl"],
            message: "Укажите корректную ссылку, начинающуюся с http:// или https://",
          });
        }
      }
      if (data.attachment === "image") {
        const image = data.image;
        if (!image || image.size === 0) {
          ctx.addIssue({ code: "custom", path: ["image"], message: "Выберите картинку" });
          return;
        }
        if (image.size > maxImageBytes) {
          ctx.addIssue({
            code: "custom",
            path: ["image"],
            message: `Картинка больше ${maxMb} МБ`,
          });
        }
        if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(image.type)) {
          ctx.addIssue({
            code: "custom",
            path: ["image"],
            message: "Поддерживаются только JPEG, PNG, WebP и GIF",
          });
        }
      }
    });
}

export type CreatePostInput = z.input<ReturnType<typeof makeCreatePostSchema>>;
export type CreatePostData = z.output<ReturnType<typeof makeCreatePostSchema>>;

export const createCommentSchema = z.object({
  postId: idSchema,
  parentId: idSchema.nullable(),
  body: z
    .string()
    .transform(cleanText)
    .pipe(
      z
        .string()
        .trim()
        .min(1, "Комментарий не может быть пустым")
        .max(
          LIMITS.commentBody,
          `Комментарий — не длиннее ${LIMITS.commentBody.toLocaleString("ru-RU")} символов`,
        ),
    ),
  authorName: authorNameSchema,
  website: honeypotSchema,
});
export type CreateCommentInput = z.input<typeof createCommentSchema>;

export const reportSchema = z.object({
  targetType: z.enum(ReportTargetType),
  targetId: idSchema,
  reason: z.enum(ReportReason, "Выберите причину"),
  details: z
    .string()
    .transform(cleanText)
    .pipe(
      z
        .string()
        .trim()
        .max(LIMITS.reportDetails, `Комментарий — не длиннее ${LIMITS.reportDetails} символов`),
    )
    .optional(),
  website: honeypotSchema,
});
export type ReportInput = z.input<typeof reportSchema>;

export const voteSchema = z.object({
  postId: idSchema,
  value: z.union([z.literal(-1), z.literal(0), z.literal(1)]),
});

/** Параметры ленты из URL. Некорректные значения молча заменяются значениями по умолчанию. */
export const feedParamsSchema = z.object({
  sort: z.enum(FEED_SORTS).catch("hot"),
  t: z.enum(TOP_PERIODS).catch("day"),
});

export const loadMoreSchema = z.object({
  boardSlug: boardSlugSchema.nullable(),
  sort: z.enum(FEED_SORTS),
  period: z.enum(TOP_PERIODS),
  offset: z.number().int().min(0).max(10_000),
});
export type LoadMoreInput = z.input<typeof loadMoreSchema>;
