import type {
  ModerationAction,
  ModerationTargetType,
  ReportReason,
  ReportStatus,
  ReportTargetType,
  StaffRole,
} from "@/generated/prisma/enums";

/** Строки таблиц админки. Даты — ISO-строки, чтобы данные сериализовались в клиент. */

export type Paged<T> = { rows: T[]; total: number; page: number; pageSize: number };

export type DeletionInfo = {
  deletedAt: string;
  reason: string | null;
  by: string | null;
} | null;

export type AdminPostRow = {
  id: number;
  title: string;
  excerpt: string;
  url: string;
  hasImage: boolean;
  hasLink: boolean;
  board: { id: number; slug: string; title: string; isDeleted: boolean };
  authorName: string;
  anonId: string;
  ipHash: string;
  score: number;
  commentCount: number;
  isPinned: boolean;
  isLocked: boolean;
  pendingReports: number;
  createdAt: string;
  deletion: DeletionInfo;
};

export type AdminCommentRow = {
  id: number;
  excerpt: string;
  contextUrl: string;
  post: { id: number; title: string; isDeleted: boolean };
  board: { slug: string; title: string };
  isReply: boolean;
  authorName: string;
  anonId: string;
  ipHash: string;
  pendingReports: number;
  createdAt: string;
  deletion: DeletionInfo;
};

export type AdminBoardRow = {
  id: number;
  slug: string;
  title: string;
  description: string;
  rules: string;
  isLocked: boolean;
  sortOrder: number;
  postCount: number;
  createdAt: string;
  deletion: DeletionInfo;
};

export type ReportTarget =
  | {
      type: "POST";
      id: number;
      title: string;
      excerpt: string;
      imageUrl: string | null;
      linkUrl: string | null;
      url: string;
      board: string;
      authorName: string;
      anonId: string;
      ipHash: string;
      createdAt: string;
      isDeleted: boolean;
    }
  | {
      type: "COMMENT";
      id: number;
      excerpt: string;
      url: string;
      postTitle: string;
      board: string;
      authorName: string;
      anonId: string;
      ipHash: string;
      createdAt: string;
      isDeleted: boolean;
    };

export type ReportGroup = {
  key: string;
  targetType: ReportTargetType;
  targetId: number;
  count: number;
  reasons: Array<{ reason: ReportReason; count: number }>;
  details: string[];
  firstAt: string;
  lastAt: string;
  target: ReportTarget | null;
};

export type ReportHistoryRow = {
  id: number;
  targetType: ReportTargetType;
  targetId: number;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
  preview: string;
  url: string | null;
};

export type AdminBanRow = {
  id: number;
  anonId: string | null;
  ipHash: string | null;
  reason: string;
  expiresAt: string | null;
  createdAt: string;
  revokedAt: string | null;
  createdBy: string;
  state: "active" | "expired" | "revoked";
};

export type AdminLogRow = {
  id: number;
  staff: string;
  action: ModerationAction;
  targetType: ModerationTargetType;
  targetId: string;
  details: string;
  createdAt: string;
};

export type AdminStaffRow = {
  id: number;
  username: string;
  role: StaffRole;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  isSelf: boolean;
};

export type BoardOption = { id: number; slug: string; title: string };
