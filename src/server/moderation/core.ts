import "server-only";

import type { z } from "zod";

import type { ModerationAction, ModerationTargetType, StaffRole } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { failure, type ActionResult } from "@/lib/action-result";
import { validationFailure } from "@/server/action-helpers";
import { authorizeStaff, type CurrentStaff } from "@/server/auth/staff";

export type Tx = Prisma.TransactionClient;

/** Ожидаемая ошибка бизнес-логики: её текст показывается сотруднику как есть. */
export class ModerationError extends Error {}

export type LogEntry = {
  action: ModerationAction;
  targetType: ModerationTargetType;
  targetId: number | string;
  details?: Prisma.InputJsonObject;
};

/** Каждое действие модерации записывается в журнал. */
export async function writeLog(tx: Tx, staffId: number, entries: LogEntry[]): Promise<void> {
  if (entries.length === 0) return;
  await tx.moderationLog.createMany({
    data: entries.map((entry) => ({
      staffId,
      action: entry.action,
      targetType: entry.targetType,
      targetId: String(entry.targetId),
      details: entry.details ?? {},
    })),
  });
}

/**
 * Обёртка для Server Actions админки: проверка сессии и роли по базе, валидация zod,
 * перевод ModerationError в понятный ответ.
 */
export async function staffAction<TSchema extends z.ZodType, TResult>(
  role: StaffRole,
  schema: TSchema,
  input: unknown,
  handler: (data: z.output<TSchema>, staff: CurrentStaff) => Promise<ActionResult<TResult>>,
): Promise<ActionResult<TResult>> {
  const auth = await authorizeStaff(role);
  if (!auth.ok) return auth;
  const parsed = schema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  try {
    return await handler(parsed.data, auth.staff);
  } catch (error) {
    if (error instanceof ModerationError) return failure(error.message);
    throw error;
  }
}
