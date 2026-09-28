import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { FEED_PAGE_SIZE, type FeedSort, type TopPeriod } from "@/lib/constants";
import { linkHost } from "@/lib/format";
import { excerpt } from "@/lib/markdown-text";
import type { FeedPage, PostCardData, PostDetail, VoteValue } from "@/lib/types";
import { prisma } from "@/server/db";

export const postCardSelect = {
  id: true,
  title: true,
  body: true,
  imageUrl: true,
  linkUrl: true,
  authorName: true,
  createdAt: true,
  score: true,
  commentCount: true,
  isPinned: true,
  isLocked: true,
  board: { select: { slug: true, title: true } },
} satisfies Prisma.PostSelect;

type PostCardRow = Prisma.PostGetPayload<{ select: typeof postCardSelect }>;

/** Видимые посетителю посты: не удалены сами и не лежат в удалённой ветке. */
export const visiblePostWhere = {
  deletedAt: null,
  board: { deletedAt: null },
} satisfies Prisma.PostWhereInput;

export function postUrl(boardSlug: string, postId: number): string {
  return `/b/${boardSlug}/p/${postId}`;
}

function toVoteValue(value: number | undefined): VoteValue {
  return value === 1 ? 1 : value === -1 ? -1 : 0;
}

export function toPostCard(row: PostCardRow, myVote: VoteValue): PostCardData {
  return {
    id: row.id,
    url: postUrl(row.board.slug, row.id),
    title: row.title,
    excerpt: excerpt(row.body),
    imageUrl: row.imageUrl,
    linkUrl: row.linkUrl,
    linkHost: linkHost(row.linkUrl),
    authorName: row.authorName,
    createdAt: row.createdAt.toISOString(),
    score: row.score,
    commentCount: row.commentCount,
    isPinned: row.isPinned,
    isLocked: row.isLocked,
    board: row.board,
    myVote,
  };
}

/** Голоса текущего посетителя для набора постов. */
export async function getVoteMap(
  anonId: string | null,
  postIds: number[],
): Promise<Map<number, VoteValue>> {
  if (!anonId || postIds.length === 0) return new Map();
  const votes = await prisma.vote.findMany({
    where: { anonId, postId: { in: postIds } },
    select: { postId: true, value: true },
  });
  return new Map(votes.map((vote) => [vote.postId, toVoteValue(vote.value)]));
}

type FeedOptions = {
  boardId?: number;
  sort: FeedSort;
  period: TopPeriod;
  offset: number;
  anonId: string | null;
  /** В ленте ветки закреплённые посты показываются отдельно сверху. */
  excludePinned?: boolean;
  limit?: number;
};

/**
 * «Горячее»: (score + commentCount × 0.5) / (часов_с_публикации + 2)^1.5.
 * Формула считается в SQL, запрос возвращает только id нужной страницы.
 */
async function hotPostIds(options: FeedOptions, take: number): Promise<number[]> {
  const boardFilter = options.boardId
    ? Prisma.sql`AND p."boardId" = ${options.boardId}`
    : Prisma.empty;
  const pinnedFilter = options.excludePinned ? Prisma.sql`AND p."isPinned" = false` : Prisma.empty;
  const rows = await prisma.$queryRaw<Array<{ id: number }>>`
    SELECT p.id
    FROM "Post" p
    JOIN "Board" b ON b.id = p."boardId"
    WHERE p."deletedAt" IS NULL
      AND b."deletedAt" IS NULL
      ${boardFilter}
      ${pinnedFilter}
    ORDER BY
      (p.score + p."commentCount" * 0.5)
        / POWER(
            GREATEST(EXTRACT(EPOCH FROM ((NOW() AT TIME ZONE 'UTC') - p."createdAt")), 0) / 3600.0 + 2,
            1.5
          ) DESC,
      p.id DESC
    LIMIT ${take} OFFSET ${options.offset}
  `;
  return rows.map((row) => row.id);
}

function periodStart(period: TopPeriod): Date | undefined {
  const hour = 60 * 60 * 1000;
  if (period === "day") return new Date(Date.now() - 24 * hour);
  if (period === "week") return new Date(Date.now() - 7 * 24 * hour);
  return undefined;
}

export async function getFeedPage(options: FeedOptions): Promise<FeedPage> {
  const limit = options.limit ?? FEED_PAGE_SIZE;
  const take = limit + 1;
  const where: Prisma.PostWhereInput = {
    ...visiblePostWhere,
    ...(options.boardId ? { boardId: options.boardId } : {}),
    ...(options.excludePinned ? { isPinned: false } : {}),
  };

  let rows: PostCardRow[];
  if (options.sort === "hot") {
    const ids = await hotPostIds(options, take);
    const found = await prisma.post.findMany({
      where: { id: { in: ids } },
      select: postCardSelect,
    });
    const byId = new Map(found.map((row) => [row.id, row]));
    rows = ids.flatMap((id) => {
      const row = byId.get(id);
      return row ? [row] : [];
    });
  } else if (options.sort === "new") {
    rows = await prisma.post.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: options.offset,
      take,
      select: postCardSelect,
    });
  } else {
    const since = periodStart(options.period);
    rows = await prisma.post.findMany({
      where: since ? { ...where, createdAt: { gte: since } } : where,
      orderBy: [{ score: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      skip: options.offset,
      take,
      select: postCardSelect,
    });
  }

  const page = rows.slice(0, limit);
  const votes = await getVoteMap(
    options.anonId,
    page.map((row) => row.id),
  );
  return {
    posts: page.map((row) => toPostCard(row, votes.get(row.id) ?? 0)),
    hasMore: rows.length > limit,
  };
}

export async function getPinnedPosts(
  boardId: number,
  anonId: string | null,
): Promise<PostCardData[]> {
  const rows = await prisma.post.findMany({
    where: { ...visiblePostWhere, boardId, isPinned: true },
    orderBy: [{ createdAt: "desc" }],
    select: postCardSelect,
  });
  const votes = await getVoteMap(
    anonId,
    rows.map((row) => row.id),
  );
  return rows.map((row) => toPostCard(row, votes.get(row.id) ?? 0));
}

export type PostPageResult =
  | { status: "ok"; post: PostDetail }
  | { status: "deleted"; id: number; board: { slug: string; title: string } }
  | { status: "not_found" };

/**
 * Пост для страницы поста. Удалённый пост отдаётся как заглушка без содержимого,
 * пост в удалённой ветке — как несуществующий.
 */
export async function getPostForPage(id: number, anonId: string | null): Promise<PostPageResult> {
  const row = await prisma.post.findUnique({
    where: { id },
    select: {
      ...postCardSelect,
      deletedAt: true,
      board: { select: { slug: true, title: true, isLocked: true, deletedAt: true } },
    },
  });
  if (!row || row.board.deletedAt) return { status: "not_found" };
  if (row.deletedAt) {
    return {
      status: "deleted",
      id: row.id,
      board: { slug: row.board.slug, title: row.board.title },
    };
  }
  const votes = await getVoteMap(anonId, [row.id]);
  const card = toPostCard(
    { ...row, board: { slug: row.board.slug, title: row.board.title } },
    votes.get(row.id) ?? 0,
  );
  return {
    status: "ok",
    post: { ...card, body: row.body, boardIsLocked: row.board.isLocked },
  };
}
