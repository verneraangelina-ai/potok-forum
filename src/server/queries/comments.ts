import "server-only";

import { COMMENT_MAX_DEPTH } from "@/lib/constants";
import type { CommentNodeData } from "@/lib/types";
import { prisma } from "@/server/db";

type Row = {
  id: number;
  parentId: number | null;
  body: string;
  authorName: string;
  createdAt: Date;
  deletedAt: Date | null;
};

/**
 * Строит дерево комментариев поста из одного запроса.
 * Удалённый комментарий остаётся в дереве как «[удалено модератором]», только если под ним
 * есть видимые ответы; иначе он скрывается целиком. Содержимое удалённых не отдаётся.
 * После COMMENT_MAX_DEPTH уровней ответы обрезаются и помечаются isTruncated.
 */
export async function getCommentTree(
  postId: number,
  rootId?: number,
): Promise<{ nodes: CommentNodeData[]; root: { id: number; parentId: number | null } | null }> {
  const rows: Row[] = await prisma.comment.findMany({
    where: { postId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      parentId: true,
      body: true,
      authorName: true,
      createdAt: true,
      deletedAt: true,
    },
  });

  const childrenOf = new Map<number | null, Row[]>();
  for (const row of rows) {
    const key = row.parentId;
    const list = childrenOf.get(key);
    if (list) list.push(row);
    else childrenOf.set(key, [row]);
  }

  function build(row: Row, depth: number): CommentNodeData | null {
    const children = (childrenOf.get(row.id) ?? [])
      .map((child) => build(child, depth + 1))
      .filter((child): child is CommentNodeData => child !== null);
    const isDeleted = row.deletedAt !== null;
    if (isDeleted && children.length === 0) return null;

    const descendantCount = children.reduce((sum, child) => sum + 1 + child.descendantCount, 0);
    const isTruncated = depth >= COMMENT_MAX_DEPTH - 1 && children.length > 0;

    return {
      id: row.id,
      parentId: row.parentId,
      depth,
      isDeleted,
      body: isDeleted ? null : row.body,
      authorName: isDeleted ? null : row.authorName,
      createdAt: row.createdAt.toISOString(),
      descendantCount,
      children: isTruncated ? [] : children,
      isTruncated,
    };
  }

  if (rootId !== undefined) {
    const rootRow = rows.find((row) => row.id === rootId);
    if (!rootRow) return { nodes: [], root: null };
    const node = build(rootRow, 0);
    return {
      nodes: node ? [node] : [],
      root: node ? { id: rootRow.id, parentId: rootRow.parentId } : null,
    };
  }

  const nodes = (childrenOf.get(null) ?? [])
    .map((row) => build(row, 0))
    .filter((node): node is CommentNodeData => node !== null);
  return { nodes, root: null };
}
