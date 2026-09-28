import { format, formatDistanceToNowStrict } from "date-fns";
import { ru } from "date-fns/locale";

/** «5 минут назад», «2 часа назад», «только что». */
export function formatRelative(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Date.now() - date.getTime() < 60_000) return "только что";
  return formatDistanceToNowStrict(date, { addSuffix: true, locale: ru });
}

/** «5 марта 2026, 14:07». */
export function formatDateTime(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return format(date, "d MMMM yyyy, HH:mm", { locale: ru });
}

export function formatDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return format(date, "d MMM yyyy", { locale: ru });
}

/** Склонение: pluralize(5, ["комментарий", "комментария", "комментариев"]) → «комментариев». */
export function pluralize(count: number, forms: readonly [string, string, string]): string {
  const abs = Math.abs(count) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
}

export function formatCount(count: number, forms: readonly [string, string, string]): string {
  return `${count.toLocaleString("ru-RU")} ${pluralize(count, forms)}`;
}

export const COMMENT_FORMS = ["комментарий", "комментария", "комментариев"] as const;
export const POST_FORMS = ["пост", "поста", "постов"] as const;
export const REPORT_FORMS = ["жалоба", "жалобы", "жалоб"] as const;
export const REPLY_FORMS = ["ответ", "ответа", "ответов"] as const;

/** Срок бана для пользователя: «навсегда» или «до 5 марта 2026, 14:07». */
export function formatBanExpiry(expiresAt: Date | string | null): string {
  return expiresAt === null ? "навсегда" : `до ${formatDateTime(expiresAt)}`;
}

/** Хост ссылки без www — для подписи рядом с внешней ссылкой. */
export function linkHost(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** Сокращает длинный идентификатор для таблиц: «a1b2c3…f9e8». */
export function shortId(value: string | null | undefined, size = 6): string {
  if (!value) return "—";
  return value.length <= size * 2 + 1 ? value : `${value.slice(0, size)}…${value.slice(-4)}`;
}
