import "server-only";

import type { CurrentStaff } from "@/server/auth/staff";
import { prisma } from "@/server/db";
import { ModerationError, writeLog } from "@/server/moderation/core";

type BoardInput = {
  slug: string;
  title: string;
  description: string;
  rules: string;
  isLocked: boolean;
};

async function assertSlugFree(slug: string, exceptId?: number) {
  // Адрес уникален среди всех веток, включая удалённые: их можно восстановить.
  const existing = await prisma.board.findUnique({ where: { slug }, select: { id: true } });
  if (existing && existing.id !== exceptId) {
    throw new ModerationError(`Адрес /b/${slug} уже занят другой веткой.`);
  }
}

export async function createBoard(staff: CurrentStaff, input: BoardInput) {
  await assertSlugFree(input.slug);
  return prisma.$transaction(async (tx) => {
    const last = await tx.board.aggregate({ _max: { sortOrder: true } });
    const board = await tx.board.create({
      data: { ...input, sortOrder: (last._max.sortOrder ?? -1) + 1 },
      select: { id: true, slug: true },
    });
    await writeLog(tx, staff.id, [
      {
        action: "BOARD_CREATE",
        targetType: "BOARD",
        targetId: board.id,
        details: { slug: board.slug },
      },
    ]);
    return board;
  });
}

export async function updateBoard(staff: CurrentStaff, id: number, input: BoardInput) {
  await assertSlugFree(input.slug, id);
  return prisma.$transaction(async (tx) => {
    const before = await tx.board.findUnique({ where: { id } });
    if (!before) throw new ModerationError("Ветка не найдена.");
    await tx.board.update({ where: { id }, data: input });
    const changed = (Object.keys(input) as Array<keyof BoardInput>).filter(
      (key) => before[key] !== input[key],
    );
    await writeLog(tx, staff.id, [
      { action: "BOARD_UPDATE", targetType: "BOARD", targetId: id, details: { changed } },
    ]);
  });
}

export async function reorderBoards(staff: CurrentStaff, ids: number[]) {
  return prisma.$transaction(async (tx) => {
    const count = await tx.board.count({ where: { id: { in: ids } } });
    if (count !== ids.length)
      throw new ModerationError("Список веток устарел — обновите страницу.");
    for (const [index, id] of ids.entries()) {
      await tx.board.update({ where: { id }, data: { sortOrder: index } });
    }
    await writeLog(tx, staff.id, [
      { action: "BOARD_REORDER", targetType: "BOARD", targetId: "*", details: { order: ids } },
    ]);
  });
}

export async function setBoardLocked(staff: CurrentStaff, id: number, value: boolean) {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.board.updateMany({
      where: { id, isLocked: !value },
      data: { isLocked: value },
    });
    if (updated.count === 0) return;
    await writeLog(tx, staff.id, [
      { action: value ? "BOARD_LOCK" : "BOARD_UNLOCK", targetType: "BOARD", targetId: id },
    ]);
  });
}

/**
 * Мягкое удаление ветки. Посты не трогаются: публичные запросы скрывают посты удалённых
 * веток, поэтому восстановление ветки возвращает всё, как было (кроме постов, удалённых отдельно).
 */
export async function deleteBoard(staff: CurrentStaff, id: number, reason: string) {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.board.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date(), deletedById: staff.id, deleteReason: reason },
    });
    if (updated.count === 0) throw new ModerationError("Ветка уже удалена или не существует.");
    await writeLog(tx, staff.id, [
      { action: "BOARD_DELETE", targetType: "BOARD", targetId: id, details: { reason } },
    ]);
  });
}

export async function restoreBoard(staff: CurrentStaff, id: number) {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.board.updateMany({
      where: { id, deletedAt: { not: null } },
      data: { deletedAt: null, deletedById: null, deleteReason: null },
    });
    if (updated.count === 0) throw new ModerationError("Ветка не удалена.");
    await writeLog(tx, staff.id, [{ action: "BOARD_RESTORE", targetType: "BOARD", targetId: id }]);
  });
}
