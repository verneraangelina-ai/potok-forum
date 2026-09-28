import { z } from "zod";

import { ReportTargetType, StaffRole } from "@/generated/prisma/enums";
import { BAN_DURATION_VALUES, LIMITS } from "@/lib/constants";
import {
  boardSlugSchema,
  cleanText,
  idListSchema,
  idSchema,
  reasonSchema,
} from "@/lib/validation/common";

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Введите логин").max(LIMITS.username.max),
  password: z.string().min(1, "Введите пароль").max(LIMITS.password.max),
});
export type LoginInput = z.input<typeof loginSchema>;

export const boardFormSchema = z.object({
  slug: boardSlugSchema,
  title: z
    .string()
    .transform(cleanText)
    .pipe(
      z
        .string()
        .trim()
        .min(LIMITS.boardTitle.min, `Название — от ${LIMITS.boardTitle.min} символов`)
        .max(LIMITS.boardTitle.max, `Название — до ${LIMITS.boardTitle.max} символов`),
    ),
  description: z
    .string()
    .trim()
    .max(LIMITS.boardDescription, `Описание — до ${LIMITS.boardDescription} символов`),
  rules: z
    .string()
    .trim()
    .max(LIMITS.boardRules, `Правила — до ${LIMITS.boardRules.toLocaleString("ru-RU")} символов`),
  isLocked: z.boolean(),
});
export type BoardFormInput = z.input<typeof boardFormSchema>;

export const boardUpdateSchema = boardFormSchema.extend({ id: idSchema });

export const reorderBoardsSchema = z.object({
  ids: z.array(idSchema).min(1).max(500),
});

export const idsWithReasonSchema = z.object({
  ids: idListSchema,
  reason: reasonSchema,
});

export const idsSchema = z.object({ ids: idListSchema });

export const toggleSchema = z.object({
  ids: idListSchema,
  value: z.boolean(),
});

export const movePostsSchema = z.object({
  ids: idListSchema,
  boardId: idSchema,
});

export const banDurationSchema = z.enum(BAN_DURATION_VALUES, "Выберите срок");

/** Бан автора конкретного поста или комментария (из админки, очереди жалоб или быстрых кнопок). */
export const banAuthorSchema = z.object({
  targetType: z.enum(ReportTargetType),
  targetId: idSchema,
  reason: reasonSchema,
  duration: banDurationSchema,
  deleteContent: z.boolean(),
});
export type BanAuthorInput = z.input<typeof banAuthorSchema>;

const hashLike = z
  .string()
  .trim()
  .max(64)
  .regex(/^[A-Za-z0-9-]*$/, "Недопустимые символы");

/** Ручное создание бана: по посту, по комментарию или по идентификаторам. */
export const createBanSchema = z
  .object({
    mode: z.enum(["post", "comment", "manual"]),
    targetId: z.number().int().positive().optional(),
    anonId: hashLike.optional(),
    ipHash: hashLike.optional(),
    reason: reasonSchema,
    duration: banDurationSchema,
  })
  .superRefine((data, ctx) => {
    if (data.mode !== "manual" && !data.targetId) {
      ctx.addIssue({ code: "custom", path: ["targetId"], message: "Укажите номер" });
    }
    if (data.mode === "manual" && !data.anonId && !data.ipHash) {
      ctx.addIssue({
        code: "custom",
        path: ["anonId"],
        message: "Укажите anonId или ipHash",
      });
    }
  });
export type CreateBanInput = z.input<typeof createBanSchema>;

export const reportDecisionSchema = z
  .object({
    targetType: z.enum(ReportTargetType),
    targetId: idSchema,
    decision: z.enum(["delete", "delete_ban", "reject"]),
    reason: reasonSchema.optional(),
    banDuration: banDurationSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.decision !== "reject" && !data.reason) {
      ctx.addIssue({ code: "custom", path: ["reason"], message: "Укажите причину" });
    }
    if (data.decision === "delete_ban" && !data.banDuration) {
      ctx.addIssue({ code: "custom", path: ["banDuration"], message: "Выберите срок бана" });
    }
  });
export type ReportDecisionInput = z.input<typeof reportDecisionSchema>;

const usernameSchema = z
  .string()
  .trim()
  .min(LIMITS.username.min, `Логин — от ${LIMITS.username.min} символов`)
  .max(LIMITS.username.max, `Логин — до ${LIMITS.username.max} символов`)
  .regex(/^[A-Za-z0-9_.-]+$/, "Только латиница, цифры, точка, дефис и подчёркивание");

export const passwordSchema = z
  .string()
  .min(LIMITS.password.min, `Пароль — от ${LIMITS.password.min} символов`)
  .max(LIMITS.password.max, `Пароль — до ${LIMITS.password.max} символов`);

export const createStaffSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  role: z.enum(StaffRole),
});
export type CreateStaffInput = z.input<typeof createStaffSchema>;

export const staffRoleSchema = z.object({ id: idSchema, role: z.enum(StaffRole) });
export const staffActiveSchema = z.object({ id: idSchema, isActive: z.boolean() });
export const staffPasswordSchema = z.object({ id: idSchema, password: passwordSchema });
export type StaffPasswordInput = z.input<typeof staffPasswordSchema>;

export const textSearchSchema = z.string().transform(cleanText).pipe(z.string().trim().max(200));

export const singleIdSchema = z.object({ id: idSchema });
export const idWithReasonSchema = z.object({ id: idSchema, reason: reasonSchema });
export const idWithValueSchema = z.object({ id: idSchema, value: z.boolean() });
export type DeleteReasonInput = z.input<typeof idsWithReasonSchema>;
