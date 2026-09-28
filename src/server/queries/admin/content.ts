import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type {
  AdminCommentRow,
  AdminPostRow,
  BoardOption,
  DeletionInfo,
  Paged,
} from "@/lib/admin-types";
import { excerpt } from "@/lib/markdown-text";
import { prisma } from "@/server/db";
import { postUrl } from "@/server/queries/posts";

export type ContentStatus = "active" | "deleted" | "all";

function deletion(row: {
  deletedAt: Date | null;
  deleteReason: string | null;
  deletedBy: { username: string } | null;
}): DeletionInfo {
  return row.deletedAt
    ? {
        deletedAt: row.deletedAt.toISOString(),
        reason: row.deleteReason,
        by: row.deletedBy?.username ?? null,
      }
    : null;
}

function statusWhere(status: ContentStatus) {
  if (status === "active") return { deletedAt: null };
  if (status === "deleted") return { deletedAt: { not: null } };
  return {};
}

/** Фильтр «все публикации автора»: совпадение по anonId ИЛИ по ipHash. */
function authorWhere(anonId?: string, ipHash?: string) {
  const or: Array<{ anonId: string } | { ipHash: string }> = [];
  if (anonId) or.push({ anonId });
  if (ipHash) or.push({ ipHash });
  return or.length > 0 ? { OR: or } : {};
}

/* ------------------------------------------------------------------ */

export const POST_SORTS = ["createdAt", "score", "commentCount", "title"] as const;
export type PostSort = (typeof POST_SORTS)[number];

export type PostFilters = {
  page: number;
  pageSize: number;
  skip: number;
  sort: PostSort;
  dir: "asc" | "desc";
  status: ContentStatus;
  boardId?: number;
  q?: string;
  anonId?: string;
  ipHash?: string;
};

export async function listAdminPosts(filters: PostFilters): Promise<Paged<AdminPostRow>> {
  const where: Prisma.PostWhereInput = {
    ...statusWhere(filters.status),
    ...(filters.boardId ? { boardId: filters.boardId } : {}),
    ...authorWhere(filters.anonId, filters.ipHash),
    ...(filters.q
      ? {
          AND: [
            {
              OR: [
                { title: { contains: filters.q, mode: "insensitive" } },
                { body: { contains: filters.q, mode: "insensitive" } },
              ],
            },
          ],
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.post.count({ where }),
    prisma.post.findMany({
      where,
      orderBy: [{ [filters.sort]: filters.dir }, { id: "desc" }],
      skip: filters.skip,
      take: filters.pageSize,
      select: {
        id: true,
        title: true,
        body: true,
        imageUrl: true,
        linkUrl: true,
        authorName: true,
        anonId: true,
        ipHash: true,
        score: true,
        commentCount: true,
        isPinned: true,
        isLocked: true,
        createdAt: true,
        deletedAt: true,
        deleteReason: true,
        deletedBy: { select: { username: true } },
        board: { select: { id: true, slug: true, title: true, deletedAt: true } },
        _count: { select: { reports: { where: { status: "PENDING", commentId: null } } } },
      },
    }),
  ]);

  return {
    total,
    page: filters.page,
    pageSize: filters.pageSize,
    rows: rows.map((row) => ({
      id: row.id,
      title: row.title,
      excerpt: excerpt(row.body, 140),
      url: postUrl(row.board.slug, row.id),
      hasImage: !!row.imageUrl,
      hasLink: !!row.linkUrl,
      board: {
        id: row.board.id,
        slug: row.board.slug,
        title: row.board.title,
        isDeleted: !!row.board.deletedAt,
      },
      authorName: row.authorName,
      anonId: row.anonId,
      ipHash: row.ipHash,
      score: row.score,
      commentCount: row.commentCount,
      isPinned: row.isPinned,
      isLocked: row.isLocked,
      pendingReports: row._count.reports,
      createdAt: row.createdAt.toISOString(),
      deletion: deletion(row),
    })),
  };
}

/* ------------------------------------------------------------------ */

export const COMMENT_SORTS = ["createdAt"] as const;

export type CommentFilters = Omit<PostFilters, "sort"> & { sort: "createdAt"; postId?: number };

export async function listAdminComments(filters: CommentFilters): Promise<Paged<AdminCommentRow>> {
  const where: Prisma.CommentWhereInput = {
    ...statusWhere(filters.status),
    ...(filters.boardId ? { post: { boardId: filters.boardId } } : {}),
    ...(filters.postId ? { postId: filters.postId } : {}),
    ...authorWhere(filters.anonId, filters.ipHash),
    ...(filters.q ? { body: { contains: filters.q, mode: "insensitive" } } : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.comment.count({ where }),
    prisma.comment.findMany({
      where,
      orderBy: [{ createdAt: filters.dir }, { id: filters.dir }],
      skip: filters.skip,
      take: filters.pageSize,
      select: {
        id: true,
        body: true,
        parentId: true,
        authorName: true,
        anonId: true,
        ipHash: true,
        createdAt: true,
        deletedAt: true,
        deleteReason: true,
        deletedBy: { select: { username: true } },
        post: {
          select: {
            id: true,
            title: true,
            deletedAt: true,
            board: { select: { slug: true, title: true } },
          },
        },
        _count: { select: { reports: { where: { status: "PENDING" } } } },
      },
    }),
  ]);

  return {
    total,
    page: filters.page,
    pageSize: filters.pageSize,
    rows: rows.map((row) => {
      const base = postUrl(row.post.board.slug, row.post.id);
      return {
        id: row.id,
        excerpt: excerpt(row.body, 160),
        // Ссылка на контекст: ветка, начинающаяся с родителя, с прокруткой к комментарию.
        contextUrl: `${base}?thread=${row.parentId ?? row.id}#comment-${row.id}`,
        post: { id: row.post.id, title: row.post.title, isDeleted: !!row.post.deletedAt },
        board: row.post.board,
        isReply: row.parentId !== null,
        authorName: row.authorName,
        anonId: row.anonId,
        ipHash: row.ipHash,
        pendingReports: row._count.reports,
        createdAt: row.createdAt.toISOString(),
        deletion: deletion(row),
      };
    }),
  };
}

/** Ветки для фильтров и переноса постов (включая удалённые — с пометкой). */
export async function listBoardOptions(includeDeleted = false): Promise<BoardOption[]> {
  return prisma.board.findMany({
    where: includeDeleted ? {} : { deletedAt: null },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: { id: true, slug: true, title: true },
  });
}
