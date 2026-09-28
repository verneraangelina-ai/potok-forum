"use server";

import { revalidatePath } from "next/cache";

import { siteConfig } from "@/config/site";
import { failure, success, type ActionResult } from "@/lib/action-result";
import { createCommentSchema, type CreateCommentInput } from "@/lib/validation/public";
import { validationFailure } from "@/server/action-helpers";
import { prisma } from "@/server/db";
import { guardPublicWrite, HONEYPOT_ERROR } from "@/server/public-guard";
import { postUrl, visiblePostWhere } from "@/server/queries/posts";

export async function createComment(
  input: CreateCommentInput,
): Promise<ActionResult<{ id: number }>> {
  const parsed = createCommentSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const data = parsed.data;
  if (data.website) return failure(HONEYPOT_ERROR);

  const post = await prisma.post.findFirst({
    where: { id: data.postId, ...visiblePostWhere },
    select: { id: true, isLocked: true, board: { select: { slug: true, isLocked: true } } },
  });
  if (!post) return failure("Пост не найден или удалён.");
  if (post.board.isLocked) return failure("Ветка закрыта: писать в неё сейчас нельзя.");
  if (post.isLocked) return failure("Комментарии к этому посту закрыты.");

  if (data.parentId) {
    const parent = await prisma.comment.findFirst({
      where: { id: data.parentId, postId: post.id, deletedAt: null },
      select: { id: true },
    });
    if (!parent) return failure("Комментарий, на который вы отвечаете, удалён.");
  }

  const guard = await guardPublicWrite("comment");
  if (!guard.ok) return guard;
  const { anonId, ipHash } = guard.identity;

  const comment = await prisma.$transaction(async (tx) => {
    const created = await tx.comment.create({
      data: {
        postId: post.id,
        parentId: data.parentId,
        body: data.body,
        authorName: data.authorName || siteConfig.defaultAuthorName,
        anonId,
        ipHash,
      },
      select: { id: true },
    });
    // Кэш счётчика обновляется SQL-запросом, чтобы не трогать updatedAt поста.
    await tx.$executeRaw`UPDATE "Post" SET "commentCount" = "commentCount" + 1 WHERE id = ${post.id}`;
    return created;
  });

  revalidatePath(postUrl(post.board.slug, post.id));
  return success({ id: comment.id });
}
