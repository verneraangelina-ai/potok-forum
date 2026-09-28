import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { ModerationAction, ReportReason, ReportStatus } from "@/generated/prisma/enums";
import type {
  AdminBanRow,
  AdminBoardRow,
  AdminLogRow,
  AdminStaffRow,
  Paged,
  ReportGroup,
  ReportHistoryRow,
  ReportTarget,
} from "@/lib/admin-types";
import { excerpt } from "@/lib/markdown-text";
import { prisma } from "@/server/db";
import { activeBanWhere } from "@/server/queries/admin/dashboard";
import { postUrl } from "@/server/queries/posts";

/* ------------------------------------------------------------------ */
/* Жалобы                                                              */
/* ------------------------------------------------------------------ */

const reportTargetSelect = {
  post: {
    select: {
      id: true,
      title: true,
      body: true,
      imageUrl: true,
      linkUrl: true,
      authorName: true,
      anonId: true,
      ipHash: true,
      createdAt: true,
      deletedAt: true,
      board: { select: { slug: true, title: true } },
    },
  },
  comment: {
    select: {
      id: true,
      body: true,
      parentId: true,
      authorName: true,
      anonId: true,
      ipHash: true,
      createdAt: true,
      deletedAt: true,
      post: { select: { id: true, title: true, board: { select: { slug: true, title: true } } } },
    },
  },
} satisfies Prisma.ReportSelect;

type ReportWithTarget = Prisma.ReportGetPayload<{ select: typeof reportTargetSelect }>;

function toTarget(report: ReportWithTarget): ReportTarget | null {
  if (report.comment) {
    const c = report.comment;
    return {
      type: "COMMENT",
      id: c.id,
      excerpt: excerpt(c.body, 400),
      url: `${postUrl(c.post.board.slug, c.post.id)}?thread=${c.parentId ?? c.id}#comment-${c.id}`,
      postTitle: c.post.title,
      board: c.post.board.title,
      authorName: c.authorName,
      anonId: c.anonId,
      ipHash: c.ipHash,
      createdAt: c.createdAt.toISOString(),
      isDeleted: !!c.deletedAt,
    };
  }
  if (report.post) {
    const p = report.post;
    return {
      type: "POST",
      id: p.id,
      title: p.title,
      excerpt: excerpt(p.body, 400),
      imageUrl: p.imageUrl,
      linkUrl: p.linkUrl,
      url: postUrl(p.board.slug, p.id),
      board: p.board.title,
      authorName: p.authorName,
      anonId: p.anonId,
      ipHash: p.ipHash,
      createdAt: p.createdAt.toISOString(),
      isDeleted: !!p.deletedAt,
    };
  }
  return null;
}

/** Жалобы в ожидании, сгруппированные по объекту. Больше жалоб — выше в очереди. */
export async function listPendingReportGroups(): Promise<ReportGroup[]> {
  const reports = await prisma.report.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "desc" },
    take: 1000,
    select: {
      id: true,
      targetType: true,
      postId: true,
      commentId: true,
      reason: true,
      details: true,
      createdAt: true,
      ...reportTargetSelect,
    },
  });

  const groups = new Map<string, ReportGroup & { reasonMap: Map<ReportReason, number> }>();
  for (const report of reports) {
    const targetId = report.targetType === "COMMENT" ? report.commentId : report.postId;
    if (targetId === null) continue;
    const key = `${report.targetType}:${targetId}`;
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        targetType: report.targetType,
        targetId,
        count: 0,
        reasons: [],
        reasonMap: new Map(),
        details: [],
        firstAt: report.createdAt.toISOString(),
        lastAt: report.createdAt.toISOString(),
        target: toTarget(report),
      };
      groups.set(key, group);
    }
    group.count += 1;
    group.reasonMap.set(report.reason, (group.reasonMap.get(report.reason) ?? 0) + 1);
    if (report.details && group.details.length < 5) group.details.push(report.details);
    // Отчёты идут от новых к старым: последний обработанный — самый ранний.
    group.firstAt = report.createdAt.toISOString();
  }

  return [...groups.values()]
    .map(({ reasonMap, ...group }) => ({
      ...group,
      reasons: [...reasonMap.entries()]
        .map(([reason, count]) => ({ reason, count }))
        .sort((a, b) => b.count - a.count),
    }))
    .sort((a, b) => b.count - a.count || b.lastAt.localeCompare(a.lastAt));
}

export async function listReportHistory(
  status: Exclude<ReportStatus, "PENDING">,
  page: number,
  pageSize: number,
): Promise<Paged<ReportHistoryRow>> {
  const where = { status };
  const [total, reports] = await Promise.all([
    prisma.report.count({ where }),
    prisma.report.findMany({
      where,
      orderBy: [{ resolvedAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        targetType: true,
        postId: true,
        commentId: true,
        reason: true,
        details: true,
        status: true,
        resolvedAt: true,
        createdAt: true,
        resolvedBy: { select: { username: true } },
        ...reportTargetSelect,
      },
    }),
  ]);
  return {
    total,
    page,
    pageSize,
    rows: reports.map((report) => {
      const target = toTarget(report);
      return {
        id: report.id,
        targetType: report.targetType,
        targetId: (report.targetType === "COMMENT" ? report.commentId : report.postId) ?? 0,
        reason: report.reason,
        details: report.details,
        status: report.status,
        resolvedBy: report.resolvedBy?.username ?? null,
        resolvedAt: report.resolvedAt?.toISOString() ?? null,
        createdAt: report.createdAt.toISOString(),
        preview: target ? (target.type === "POST" ? target.title : target.excerpt) : "—",
        url: target?.url ?? null,
      };
    }),
  };
}

/* ------------------------------------------------------------------ */
/* Баны                                                                */
/* ------------------------------------------------------------------ */

export type BanStateFilter = "active" | "expired" | "revoked" | "all";

function banStateWhere(state: BanStateFilter, now: Date): Prisma.BanWhereInput {
  if (state === "active") return activeBanWhere(now);
  if (state === "expired") return { revokedAt: null, expiresAt: { lte: now } };
  if (state === "revoked") return { revokedAt: { not: null } };
  return {};
}

export async function listBans(
  state: BanStateFilter,
  page: number,
  pageSize: number,
  q?: string,
): Promise<Paged<AdminBanRow>> {
  const now = new Date();
  const where: Prisma.BanWhereInput = {
    ...banStateWhere(state, now),
    ...(q
      ? {
          AND: [
            {
              OR: [
                { anonId: { contains: q } },
                { ipHash: { contains: q } },
                { reason: { contains: q, mode: "insensitive" } },
              ],
            },
          ],
        }
      : {}),
  };
  const [total, bans] = await Promise.all([
    prisma.ban.count({ where }),
    prisma.ban.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { createdBy: { select: { username: true } } },
    }),
  ]);
  return {
    total,
    page,
    pageSize,
    rows: bans.map((ban) => ({
      id: ban.id,
      anonId: ban.anonId,
      ipHash: ban.ipHash,
      reason: ban.reason,
      expiresAt: ban.expiresAt?.toISOString() ?? null,
      createdAt: ban.createdAt.toISOString(),
      revokedAt: ban.revokedAt?.toISOString() ?? null,
      createdBy: ban.createdBy.username,
      state: ban.revokedAt
        ? "revoked"
        : ban.expiresAt && ban.expiresAt <= now
          ? "expired"
          : "active",
    })),
  };
}

/* ------------------------------------------------------------------ */
/* Журнал, сотрудники, ветки                                           */
/* ------------------------------------------------------------------ */

export async function listModerationLog(
  filters: { staffId?: number; action?: ModerationAction },
  page: number,
  pageSize: number,
): Promise<Paged<AdminLogRow>> {
  const where: Prisma.ModerationLogWhereInput = {
    ...(filters.staffId ? { staffId: filters.staffId } : {}),
    ...(filters.action ? { action: filters.action } : {}),
  };
  const [total, entries] = await Promise.all([
    prisma.moderationLog.count({ where }),
    prisma.moderationLog.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { staff: { select: { username: true } } },
    }),
  ]);
  return {
    total,
    page,
    pageSize,
    rows: entries.map((entry) => ({
      id: entry.id,
      staff: entry.staff.username,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      details: JSON.stringify(entry.details),
      createdAt: entry.createdAt.toISOString(),
    })),
  };
}

export async function listStaff(currentId: number): Promise<AdminStaffRow[]> {
  const users = await prisma.staffUser.findMany({
    orderBy: [{ role: "asc" }, { username: "asc" }],
    select: {
      id: true,
      username: true,
      role: true,
      isActive: true,
      createdAt: true,
      lastLoginAt: true,
    },
  });
  return users.map((user) => ({
    ...user,
    createdAt: user.createdAt.toISOString(),
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    isSelf: user.id === currentId,
  }));
}

export async function listStaffOptions() {
  return prisma.staffUser.findMany({
    orderBy: { username: "asc" },
    select: { id: true, username: true },
  });
}

export async function listAdminBoards(): Promise<AdminBoardRow[]> {
  const boards = await prisma.board.findMany({
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    include: {
      deletedBy: { select: { username: true } },
      _count: { select: { posts: { where: { deletedAt: null } } } },
    },
  });
  return boards.map((board) => ({
    id: board.id,
    slug: board.slug,
    title: board.title,
    description: board.description,
    rules: board.rules,
    isLocked: board.isLocked,
    sortOrder: board.sortOrder,
    postCount: board._count.posts,
    createdAt: board.createdAt.toISOString(),
    deletion: board.deletedAt
      ? {
          deletedAt: board.deletedAt.toISOString(),
          reason: board.deleteReason,
          by: board.deletedBy?.username ?? null,
        }
      : null,
  }));
}
