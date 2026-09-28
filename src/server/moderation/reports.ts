import "server-only";

import type { ReportTargetType } from "@/generated/prisma/enums";
import type { BanDuration } from "@/lib/constants";
import type { CurrentStaff } from "@/server/auth/staff";
import { prisma } from "@/server/db";
import { banAuthor } from "@/server/moderation/bans";
import { deleteComments, deletePosts } from "@/server/moderation/content";
import { ModerationError, writeLog } from "@/server/moderation/core";

type Decision = {
  targetType: ReportTargetType;
  targetId: number;
  decision: "delete" | "delete_ban" | "reject";
  reason?: string;
  banDuration?: BanDuration;
};

/**
 * Решение по всем жалобам в ожидании на один объект: удалить, удалить и забанить автора
 * или отклонить. Жалобы группируются по объекту, поэтому решение принимается сразу для всех.
 */
export async function decideReports(staff: CurrentStaff, input: Decision) {
  return prisma.$transaction(async (tx) => {
    const targetWhere =
      input.targetType === "POST"
        ? { targetType: "POST" as const, postId: input.targetId, commentId: null }
        : { targetType: "COMMENT" as const, commentId: input.targetId };

    const pending = await tx.report.count({ where: { ...targetWhere, status: "PENDING" } });
    if (pending === 0) throw new ModerationError("По этому объекту нет жалоб в ожидании.");

    if (input.decision === "reject") {
      await tx.report.updateMany({
        where: { ...targetWhere, status: "PENDING" },
        data: { status: "REJECTED", resolvedById: staff.id, resolvedAt: new Date() },
      });
      await writeLog(tx, staff.id, [
        {
          action: "REPORT_REJECT",
          targetType: input.targetType,
          targetId: input.targetId,
          details: { reports: pending },
        },
      ]);
      return { pending };
    }

    const reason = input.reason ?? "Нарушение правил";
    // Сначала отмечаем жалобы как принятые, затем удаляем объект (и при необходимости баним).
    await tx.report.updateMany({
      where: { ...targetWhere, status: "PENDING" },
      data: { status: "RESOLVED", resolvedById: staff.id, resolvedAt: new Date() },
    });
    await writeLog(tx, staff.id, [
      {
        action: "REPORT_RESOLVE",
        targetType: input.targetType,
        targetId: input.targetId,
        details: { reports: pending, decision: input.decision, reason },
      },
    ]);

    if (input.decision === "delete_ban") {
      if (!input.banDuration) throw new ModerationError("Выберите срок бана.");
      await banAuthor(
        staff,
        {
          targetType: input.targetType,
          targetId: input.targetId,
          reason,
          duration: input.banDuration,
          deleteContent: true,
        },
        tx,
      );
    } else if (input.targetType === "POST") {
      await deletePosts(staff, [input.targetId], reason, tx);
    } else {
      await deleteComments(staff, [input.targetId], reason, tx);
    }
    return { pending };
  });
}
