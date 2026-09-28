import "server-only";

import type { ReportReason, ReportStatus, ReportTargetType } from "@/generated/prisma/enums";
import { excerpt } from "@/lib/markdown-text";
import { prisma } from "@/server/db";

/** Условие «бан действует сейчас». */
export function activeBanWhere(now = new Date()) {
  return {
    revokedAt: null,
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
  };
}

export async function countPendingReports(): Promise<number> {
  return prisma.report.count({ where: { status: "PENDING" } });
}

export type DashboardStats = {
  posts24h: number;
  comments24h: number;
  pendingReports: number;
  activeBans: number;
};

export async function getDashboardStats(): Promise<DashboardStats> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [posts24h, comments24h, pendingReports, activeBans] = await Promise.all([
    prisma.post.count({ where: { createdAt: { gte: since } } }),
    prisma.comment.count({ where: { createdAt: { gte: since } } }),
    countPendingReports(),
    prisma.ban.count({ where: activeBanWhere() }),
  ]);
  return { posts24h, comments24h, pendingReports, activeBans };
}

export type ActivityPoint = { day: string; posts: number; comments: number };

/** Посты и комментарии по дням (UTC) за последние 30 дней, включая дни без активности. */
export async function getActivity30Days(): Promise<ActivityPoint[]> {
  return prisma.$queryRaw<ActivityPoint[]>`
    WITH days AS (
      SELECT generate_series(
        (NOW() AT TIME ZONE 'UTC')::date - 29,
        (NOW() AT TIME ZONE 'UTC')::date,
        interval '1 day'
      )::date AS day
    ),
    p AS (
      SELECT "createdAt"::date AS day, COUNT(*)::int AS n
      FROM "Post"
      WHERE "createdAt" >= (NOW() AT TIME ZONE 'UTC')::date - 29
      GROUP BY 1
    ),
    c AS (
      SELECT "createdAt"::date AS day, COUNT(*)::int AS n
      FROM "Comment"
      WHERE "createdAt" >= (NOW() AT TIME ZONE 'UTC')::date - 29
      GROUP BY 1
    )
    SELECT to_char(days.day, 'YYYY-MM-DD') AS day,
           COALESCE(p.n, 0) AS posts,
           COALESCE(c.n, 0) AS comments
    FROM days
    LEFT JOIN p ON p.day = days.day
    LEFT JOIN c ON c.day = days.day
    ORDER BY days.day`;
}

export type RecentReport = {
  id: number;
  targetType: ReportTargetType;
  reason: ReportReason;
  status: ReportStatus;
  createdAt: string;
  preview: string;
  href: string | null;
};

export async function getRecentReports(limit = 5): Promise<RecentReport[]> {
  const reports = await prisma.report.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      targetType: true,
      reason: true,
      status: true,
      createdAt: true,
      post: { select: { id: true, title: true, board: { select: { slug: true } } } },
      comment: { select: { id: true, body: true, parentId: true } },
    },
  });
  return reports.map((report) => {
    const postHref = report.post ? `/b/${report.post.board.slug}/p/${report.post.id}` : null;
    return {
      id: report.id,
      targetType: report.targetType,
      reason: report.reason,
      status: report.status,
      createdAt: report.createdAt.toISOString(),
      preview:
        report.targetType === "COMMENT"
          ? excerpt(report.comment?.body ?? "", 120)
          : (report.post?.title ?? "—"),
      href:
        report.targetType === "COMMENT" && report.comment && postHref
          ? `${postHref}?thread=${report.comment.parentId ?? report.comment.id}#comment-${report.comment.id}`
          : postHref,
    };
  });
}
