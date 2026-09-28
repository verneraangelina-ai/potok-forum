import "server-only";

import type { CurrentStaff } from "@/server/auth/staff";
import { prisma } from "@/server/db";
import { ModerationError, writeLog, type Tx } from "@/server/moderation/core";

/** Закрывает жалобы в ожидании на удалённые объекты — они больше не требуют внимания. */
async function resolvePendingReports(
  tx: Tx,
  staffId: number,
  where: { postIds?: number[]; commentIds?: number[] },
) {
  const now = new Date();
  if (where.postIds?.length) {
    await tx.report.updateMany({
      where: { status: "PENDING", targetType: "POST", postId: { in: where.postIds } },
      data: { status: "RESOLVED", resolvedById: staffId, resolvedAt: now },
    });
  }
  if (where.commentIds?.length) {
    await tx.report.updateMany({
      where: { status: "PENDING", targetType: "COMMENT", commentId: { in: where.commentIds } },
      data: { status: "RESOLVED", resolvedById: staffId, resolvedAt: now },
    });
  }
}

/* ------------------------------------------------------------------ */
/* Посты                                                               */
/* ------------------------------------------------------------------ */

export async function deletePosts(staff: CurrentStaff, ids: number[], reason: string, tx?: Tx) {
  const run = async (db: Tx) => {
    const targets = await db.post.findMany({
      where: { id: { in: ids }, deletedAt: null },
      select: { id: true, title: true },
    });
    if (targets.length === 0) return 0;
    const targetIds = targets.map((post) => post.id);
    await db.post.updateMany({
      where: { id: { in: targetIds } },
      data: { deletedAt: new Date(), deletedById: staff.id, deleteReason: reason },
    });
    await resolvePendingReports(db, staff.id, { postIds: targetIds });
    await writeLog(
      db,
      staff.id,
      targets.map((post) => ({
        action: "POST_DELETE" as const,
        targetType: "POST" as const,
        targetId: post.id,
        details: { reason, title: post.title },
      })),
    );
    return targets.length;
  };
  return tx ? run(tx) : prisma.$transaction(run);
}

export async function restorePosts(staff: CurrentStaff, ids: number[]) {
  return prisma.$transaction(async (tx) => {
    const targets = await tx.post.findMany({
      where: { id: { in: ids }, deletedAt: { not: null } },
      select: { id: true, title: true },
    });
    if (targets.length === 0) return 0;
    await tx.post.updateMany({
      where: { id: { in: targets.map((post) => post.id) } },
      data: { deletedAt: null, deletedById: null, deleteReason: null },
    });
    await writeLog(
      tx,
      staff.id,
      targets.map((post) => ({
        action: "POST_RESTORE" as const,
        targetType: "POST" as const,
        targetId: post.id,
        details: { title: post.title },
      })),
    );
    return targets.length;
  });
}

export async function setPostsPinned(staff: CurrentStaff, ids: number[], value: boolean) {
  return prisma.$transaction(async (tx) => {
    const targets = await tx.post.findMany({
      where: { id: { in: ids }, isPinned: !value },
      select: { id: true },
    });
    if (targets.length === 0) return 0;
    await tx.post.updateMany({
      where: { id: { in: targets.map((post) => post.id) } },
      data: { isPinned: value },
    });
    await writeLog(
      tx,
      staff.id,
      targets.map((post) => ({
        action: value ? ("POST_PIN" as const) : ("POST_UNPIN" as const),
        targetType: "POST" as const,
        targetId: post.id,
      })),
    );
    return targets.length;
  });
}

export async function setPostsLocked(staff: CurrentStaff, ids: number[], value: boolean) {
  return prisma.$transaction(async (tx) => {
    const targets = await tx.post.findMany({
      where: { id: { in: ids }, isLocked: !value },
      select: { id: true },
    });
    if (targets.length === 0) return 0;
    await tx.post.updateMany({
      where: { id: { in: targets.map((post) => post.id) } },
      data: { isLocked: value },
    });
    await writeLog(
      tx,
      staff.id,
      targets.map((post) => ({
        action: value ? ("POST_LOCK" as const) : ("POST_UNLOCK" as const),
        targetType: "POST" as const,
        targetId: post.id,
      })),
    );
    return targets.length;
  });
}

export async function movePosts(staff: CurrentStaff, ids: number[], boardId: number) {
  return prisma.$transaction(async (tx) => {
    const board = await tx.board.findFirst({
      where: { id: boardId, deletedAt: null },
      select: { id: true, slug: true, title: true },
    });
    if (!board) throw new ModerationError("Ветка назначения не найдена или удалена.");
    const targets = await tx.post.findMany({
      where: { id: { in: ids }, boardId: { not: board.id } },
      select: { id: true, board: { select: { slug: true } } },
    });
    if (targets.length === 0) return 0;
    await tx.post.updateMany({
      where: { id: { in: targets.map((post) => post.id) } },
      data: { boardId: board.id },
    });
    await writeLog(
      tx,
      staff.id,
      targets.map((post) => ({
        action: "POST_MOVE" as const,
        targetType: "POST" as const,
        targetId: post.id,
        details: { from: post.board.slug, to: board.slug },
      })),
    );
    return targets.length;
  });
}

/* ------------------------------------------------------------------ */
/* Комментарии                                                         */
/* ------------------------------------------------------------------ */

/** Меняет кэш commentCount у постов на delta за каждый затронутый комментарий. */
async function adjustCommentCounts(tx: Tx, postIds: number[], sign: 1 | -1) {
  const perPost = new Map<number, number>();
  for (const postId of postIds) perPost.set(postId, (perPost.get(postId) ?? 0) + 1);
  for (const [postId, count] of perPost) {
    const delta = sign * count;
    // SQL-запрос, чтобы не трогать updatedAt поста; счётчик не уходит ниже нуля.
    await tx.$executeRaw`
      UPDATE "Post" SET "commentCount" = GREATEST("commentCount" + ${delta}, 0) WHERE id = ${postId}`;
  }
}

export async function deleteComments(staff: CurrentStaff, ids: number[], reason: string, tx?: Tx) {
  const run = async (db: Tx) => {
    const targets = await db.comment.findMany({
      where: { id: { in: ids }, deletedAt: null },
      select: { id: true, postId: true },
    });
    if (targets.length === 0) return 0;
    const targetIds = targets.map((comment) => comment.id);
    await db.comment.updateMany({
      where: { id: { in: targetIds } },
      data: { deletedAt: new Date(), deletedById: staff.id, deleteReason: reason },
    });
    await adjustCommentCounts(
      db,
      targets.map((comment) => comment.postId),
      -1,
    );
    await resolvePendingReports(db, staff.id, { commentIds: targetIds });
    await writeLog(
      db,
      staff.id,
      targets.map((comment) => ({
        action: "COMMENT_DELETE" as const,
        targetType: "COMMENT" as const,
        targetId: comment.id,
        details: { reason, postId: comment.postId },
      })),
    );
    return targets.length;
  };
  return tx ? run(tx) : prisma.$transaction(run);
}

export async function restoreComments(staff: CurrentStaff, ids: number[]) {
  return prisma.$transaction(async (tx) => {
    const targets = await tx.comment.findMany({
      where: { id: { in: ids }, deletedAt: { not: null } },
      select: { id: true, postId: true },
    });
    if (targets.length === 0) return 0;
    await tx.comment.updateMany({
      where: { id: { in: targets.map((comment) => comment.id) } },
      data: { deletedAt: null, deletedById: null, deleteReason: null },
    });
    await adjustCommentCounts(
      tx,
      targets.map((comment) => comment.postId),
      1,
    );
    await writeLog(
      tx,
      staff.id,
      targets.map((comment) => ({
        action: "COMMENT_RESTORE" as const,
        targetType: "COMMENT" as const,
        targetId: comment.id,
        details: { postId: comment.postId },
      })),
    );
    return targets.length;
  });
}
