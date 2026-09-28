"use server";

import { failure, success, type ActionResult } from "@/lib/action-result";
import type { FeedPage } from "@/lib/types";
import { loadMoreSchema, type LoadMoreInput } from "@/lib/validation/public";
import { getAnonId } from "@/server/identity";
import { getBoardBySlug } from "@/server/queries/boards";
import { getFeedPage } from "@/server/queries/posts";

/** Следующая страница ленты для кнопки «Загрузить ещё». */
export async function loadMorePosts(input: LoadMoreInput): Promise<ActionResult<FeedPage>> {
  const parsed = loadMoreSchema.safeParse(input);
  if (!parsed.success) return failure("Некорректный запрос.");
  const { boardSlug, sort, period, offset } = parsed.data;

  let boardId: number | undefined;
  if (boardSlug) {
    const board = await getBoardBySlug(boardSlug);
    if (!board) return failure("Ветка не найдена.");
    boardId = board.id;
  }

  const page = await getFeedPage({
    boardId,
    sort,
    period,
    offset,
    anonId: await getAnonId(),
    excludePinned: boardId !== undefined,
  });
  return success(page);
}
