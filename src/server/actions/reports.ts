"use server";

import { failure, success, type ActionResult } from "@/lib/action-result";
import { reportSchema, type ReportInput } from "@/lib/validation/public";
import { validationFailure } from "@/server/action-helpers";
import { prisma } from "@/server/db";
import { guardPublicWrite, HONEYPOT_ERROR } from "@/server/public-guard";
import { visiblePostWhere } from "@/server/queries/posts";

export async function createReport(input: ReportInput): Promise<ActionResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const data = parsed.data;
  if (data.website) return failure(HONEYPOT_ERROR);

  let postId: number;
  let commentId: number | null = null;
  if (data.targetType === "POST") {
    const post = await prisma.post.findFirst({
      where: { id: data.targetId, ...visiblePostWhere },
      select: { id: true },
    });
    if (!post) return failure("Пост не найден или уже удалён.");
    postId = post.id;
  } else {
    const comment = await prisma.comment.findFirst({
      where: { id: data.targetId, deletedAt: null, post: visiblePostWhere },
      select: { id: true, postId: true },
    });
    if (!comment) return failure("Комментарий не найден или уже удалён.");
    postId = comment.postId;
    commentId = comment.id;
  }

  const guard = await guardPublicWrite("report");
  if (!guard.ok) return guard;
  const { anonId } = guard.identity;

  const duplicate = await prisma.report.findFirst({
    where: {
      reporterAnonId: anonId,
      status: "PENDING",
      targetType: data.targetType,
      ...(commentId ? { commentId } : { postId, commentId: null }),
    },
    select: { id: true },
  });
  if (duplicate) {
    return success(null, "Вы уже пожаловались — жалоба ждёт рассмотрения.");
  }

  await prisma.report.create({
    data: {
      targetType: data.targetType,
      postId,
      commentId,
      reason: data.reason,
      details: data.details || null,
      reporterAnonId: anonId,
    },
  });
  return success(null, "Жалоба отправлена. Спасибо!");
}
