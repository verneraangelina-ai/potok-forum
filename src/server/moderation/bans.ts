import "server-only";

import type { ReportTargetType } from "@/generated/prisma/enums";
import { banExpiresAt, type BanDuration } from "@/lib/constants";
import type { CurrentStaff } from "@/server/auth/staff";
import { prisma } from "@/server/db";
import { deleteComments, deletePosts } from "@/server/moderation/content";
import { ModerationError, writeLog, type Tx } from "@/server/moderation/core";

async function findAuthor(tx: Tx, targetType: ReportTargetType, targetId: number) {
  const author =
    targetType === "POST"
      ? await tx.post.findUnique({
          where: { id: targetId },
          select: { anonId: true, ipHash: true },
        })
      : await tx.comment.findUnique({
          where: { id: targetId },
          select: { anonId: true, ipHash: true },
        });
  if (!author) {
    throw new ModerationError(targetType === "POST" ? "Пост не найден." : "Комментарий не найден.");
  }
  return author;
}

async function insertBan(
  tx: Tx,
  staff: CurrentStaff,
  data: { anonId: string | null; ipHash: string | null; reason: string; duration: BanDuration },
  source?: { targetType: ReportTargetType; targetId: number },
) {
  const ban = await tx.ban.create({
    data: {
      anonId: data.anonId,
      ipHash: data.ipHash,
      reason: data.reason,
      expiresAt: banExpiresAt(data.duration),
      createdById: staff.id,
    },
    select: { id: true, expiresAt: true },
  });
  await writeLog(tx, staff.id, [
    {
      action: "BAN_CREATE",
      targetType: "BAN",
      targetId: ban.id,
      details: {
        reason: data.reason,
        duration: data.duration,
        expiresAt: ban.expiresAt?.toISOString() ?? null,
        ...(source ? { sourceType: source.targetType, sourceId: source.targetId } : {}),
      },
    },
  ]);
  return ban;
}

/**
 * Бан автора поста или комментария по его anonId и ipHash одновременно.
 * При deleteContent объект сразу удаляется с той же причиной.
 */
export async function banAuthor(
  staff: CurrentStaff,
  input: {
    targetType: ReportTargetType;
    targetId: number;
    reason: string;
    duration: BanDuration;
    deleteContent: boolean;
  },
  outerTx?: Tx,
) {
  const run = async (tx: Tx) => {
    const author = await findAuthor(tx, input.targetType, input.targetId);
    const ban = await insertBan(
      tx,
      staff,
      {
        anonId: author.anonId,
        ipHash: author.ipHash,
        reason: input.reason,
        duration: input.duration,
      },
      { targetType: input.targetType, targetId: input.targetId },
    );
    if (input.deleteContent) {
      if (input.targetType === "POST") await deletePosts(staff, [input.targetId], input.reason, tx);
      else await deleteComments(staff, [input.targetId], input.reason, tx);
    }
    return ban;
  };
  return outerTx ? run(outerTx) : prisma.$transaction(run);
}

/** Ручной бан: по номеру поста, комментария или по идентификаторам. */
export async function createBan(
  staff: CurrentStaff,
  input: {
    mode: "post" | "comment" | "manual";
    targetId?: number;
    anonId?: string;
    ipHash?: string;
    reason: string;
    duration: BanDuration;
  },
) {
  return prisma.$transaction(async (tx) => {
    if (input.mode === "manual") {
      return insertBan(tx, staff, {
        anonId: input.anonId || null,
        ipHash: input.ipHash || null,
        reason: input.reason,
        duration: input.duration,
      });
    }
    if (!input.targetId) throw new ModerationError("Укажите номер.");
    const targetType = input.mode === "post" ? "POST" : "COMMENT";
    const author = await findAuthor(tx, targetType, input.targetId);
    return insertBan(
      tx,
      staff,
      {
        anonId: author.anonId,
        ipHash: author.ipHash,
        reason: input.reason,
        duration: input.duration,
      },
      { targetType, targetId: input.targetId },
    );
  });
}

export async function revokeBans(staff: CurrentStaff, ids: number[]) {
  return prisma.$transaction(async (tx) => {
    const targets = await tx.ban.findMany({
      where: { id: { in: ids }, revokedAt: null },
      select: { id: true, reason: true },
    });
    if (targets.length === 0) return 0;
    await tx.ban.updateMany({
      where: { id: { in: targets.map((ban) => ban.id) } },
      data: { revokedAt: new Date() },
    });
    await writeLog(
      tx,
      staff.id,
      targets.map((ban) => ({
        action: "BAN_REVOKE" as const,
        targetType: "BAN" as const,
        targetId: ban.id,
        details: { reason: ban.reason },
      })),
    );
    return targets.length;
  });
}
