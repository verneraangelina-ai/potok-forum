/** Общие настройки cookie анонимного посетителя. Используются и в proxy, и в Server Actions. */
export const ANON_COOKIE_NAME = "anon_id";
export const ANON_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const anonCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
  maxAge: ANON_COOKIE_MAX_AGE,
} as const;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidAnonId(value: string | undefined | null): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}
