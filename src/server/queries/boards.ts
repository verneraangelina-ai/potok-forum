import "server-only";

import { cache } from "react";

import type { BoardDetail, BoardSummary, BoardWithCount } from "@/lib/types";
import { prisma } from "@/server/db";

const boardSelect = {
  id: true,
  slug: true,
  title: true,
  description: true,
  isLocked: true,
} as const;

const boardOrder = [{ sortOrder: "asc" as const }, { id: "asc" as const }];

/** Все неудалённые ветки в порядке сортировки. */
export const listBoards = cache(async (): Promise<BoardSummary[]> => {
  return prisma.board.findMany({
    where: { deletedAt: null },
    orderBy: boardOrder,
    select: boardSelect,
  });
});

/** Ветки с количеством неудалённых постов — для страницы /boards. */
export async function listBoardsWithCounts(): Promise<BoardWithCount[]> {
  const boards = await prisma.board.findMany({
    where: { deletedAt: null },
    orderBy: boardOrder,
    select: {
      ...boardSelect,
      _count: { select: { posts: { where: { deletedAt: null } } } },
    },
  });
  return boards.map(({ _count, ...board }) => ({ ...board, postCount: _count.posts }));
}

/** Неудалённая ветка по адресу или null (удалённая ветка для посетителей не существует). */
export const getBoardBySlug = cache(async (slug: string): Promise<BoardDetail | null> => {
  return prisma.board.findFirst({
    where: { slug, deletedAt: null },
    select: { ...boardSelect, rules: true },
  });
});
