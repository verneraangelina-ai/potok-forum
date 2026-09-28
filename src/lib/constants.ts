import type {
  ModerationAction,
  ReportReason,
  ReportStatus,
  StaffRole,
} from "@/generated/prisma/enums";

export const FEED_PAGE_SIZE = 20;
/** Уровень вложенности, после которого вместо ответов показывается «Продолжить ветку». */
export const COMMENT_MAX_DEPTH = 6;
export const ADMIN_PAGE_SIZE = 25;

export const LIMITS = {
  boardSlug: { min: 2, max: 32 },
  boardTitle: { min: 2, max: 64 },
  boardDescription: 300,
  boardRules: 5000,
  postTitle: { min: 3, max: 200 },
  postBody: 10_000,
  commentBody: 5_000,
  authorName: 32,
  reportDetails: 500,
  reason: 500,
  linkUrl: 2048,
  username: { min: 3, max: 32 },
  password: { min: 8, max: 128 },
  imageMaxSide: 2000,
} as const;

export const FEED_SORTS = ["hot", "new", "top"] as const;
export type FeedSort = (typeof FEED_SORTS)[number];
export const FEED_SORT_LABELS: Record<FeedSort, string> = {
  hot: "Горячее",
  new: "Новое",
  top: "Лучшее",
};

export const TOP_PERIODS = ["day", "week", "all"] as const;
export type TopPeriod = (typeof TOP_PERIODS)[number];
export const TOP_PERIOD_LABELS: Record<TopPeriod, string> = {
  day: "За день",
  week: "За неделю",
  all: "За всё время",
};

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  SPAM: "Спам или реклама",
  OFFENSIVE: "Оскорбления или травля",
  ILLEGAL: "Незаконный контент",
  OFFTOPIC: "Не по теме ветки",
  OTHER: "Другое",
};

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  PENDING: "В ожидании",
  RESOLVED: "Принята",
  REJECTED: "Отклонена",
};

/** Готовые причины удаления, которые модератор выбирает в диалоге. */
export const DELETE_REASON_PRESETS = [
  "Спам или реклама",
  "Оскорбления или травля",
  "Незаконный контент",
  "Не по теме ветки",
  "Нарушение правил ветки",
  "Дубликат",
] as const;

export const BAN_DURATIONS = [
  { value: "1h", label: "1 час", ms: 60 * 60 * 1000 },
  { value: "1d", label: "1 день", ms: 24 * 60 * 60 * 1000 },
  { value: "7d", label: "7 дней", ms: 7 * 24 * 60 * 60 * 1000 },
  { value: "30d", label: "30 дней", ms: 30 * 24 * 60 * 60 * 1000 },
  { value: "forever", label: "Навсегда", ms: null },
] as const;
export type BanDuration = (typeof BAN_DURATIONS)[number]["value"];
export const BAN_DURATION_VALUES = BAN_DURATIONS.map((d) => d.value) as [
  BanDuration,
  ...BanDuration[],
];

export function banExpiresAt(duration: BanDuration, from: Date = new Date()): Date | null {
  const found = BAN_DURATIONS.find((d) => d.value === duration);
  if (!found || found.ms === null) return null;
  return new Date(from.getTime() + found.ms);
}

export const ROLE_LABELS: Record<StaffRole, string> = {
  ADMIN: "Администратор",
  MODERATOR: "Модератор",
};

export const MODERATION_ACTION_LABELS: Record<ModerationAction, string> = {
  BOARD_CREATE: "Создание ветки",
  BOARD_UPDATE: "Изменение ветки",
  BOARD_REORDER: "Порядок веток",
  BOARD_LOCK: "Ветка закрыта на запись",
  BOARD_UNLOCK: "Ветка открыта для записи",
  BOARD_DELETE: "Удаление ветки",
  BOARD_RESTORE: "Восстановление ветки",
  POST_DELETE: "Удаление поста",
  POST_RESTORE: "Восстановление поста",
  POST_PIN: "Пост закреплён",
  POST_UNPIN: "Пост откреплён",
  POST_LOCK: "Комментарии закрыты",
  POST_UNLOCK: "Комментарии открыты",
  POST_MOVE: "Перенос поста",
  COMMENT_DELETE: "Удаление комментария",
  COMMENT_RESTORE: "Восстановление комментария",
  REPORT_RESOLVE: "Жалоба принята",
  REPORT_REJECT: "Жалоба отклонена",
  BAN_CREATE: "Бан",
  BAN_REVOKE: "Снятие бана",
  STAFF_CREATE: "Новый сотрудник",
  STAFF_ROLE_CHANGE: "Смена роли",
  STAFF_ACTIVATE: "Сотрудник активирован",
  STAFF_DEACTIVATE: "Сотрудник деактивирован",
  STAFF_PASSWORD_RESET: "Сброс пароля",
};

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;
