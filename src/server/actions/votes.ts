"use server";

import type { z } from "zod";

import { failure, success, type ActionResult } from "@/lib/action-result";
import type { VoteValue } from "@/lib/types";
import { voteSchema } from "@/lib/validation/public";
import { prisma } from "@/server/db";
import { guardPublicWrite } from "@/server/public-guard";
import { visiblePostWhere } from "@/server/queries/posts";

/**
 * Устанавливает голос посетителя за пост: 1, -1 или 0 (снять голос).
 * Кэш score пересчитывается суммой голосов в той же транзакции.
 */
export async function votePost(
  input: z.input<typeof voteSchema>,
): Promise<ActionResult<{ score: number; vote: VoteValue }>> {
  const parsed = voteSchema.safeParse(input);
  if (!parsed.success) return failure("Некорректный запрос.");
  const { postId, value } = parsed.data;

  const post = await prisma.post.findFirst({
    where: { id: postId, ...visiblePostWhere },
    select: { id: true },
  });
  if (!post) return failure("Пост не найден или удалён.");

  const guard = await guardPublicWrite("vote");
  if (!guard.ok) return guard;
  const { anonId, ipHash } = guard.identity;

  const score = await prisma.$transaction(async (tx) => {
    if (value === 0) {
      await tx.vote.deleteMany({ where: { postId, anonId } });
    } else {
      await tx.vote.upsert({
        where: { postId_anonId: { postId, anonId } },
        create: { postId, anonId, ipHash, value },
        update: { value, ipHash },
      });
    }
    const rows = await tx.$queryRaw<Array<{ score: number }>>`
      UPDATE "Post"
      SET score = (SELECT COALESCE(SUM(value), 0) FROM "Vote" WHERE "postId" = ${postId})::int
      WHERE id = ${postId}
      RETURNING score`;
    return rows[0]?.score ?? 0;
  });

  return success({ score, vote: value });
}
