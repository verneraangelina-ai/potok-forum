/** Информация о бане, которую показываем заблокированному посетителю. */
export type BanNotice = {
  reason: string;
  /** ISO-строка или null для бессрочного бана */
  expiresAt: string | null;
};

export type ActionFailure = {
  ok: false;
  error: string;
  fieldErrors?: Record<string, string[] | undefined>;
  ban?: BanNotice;
  retryAfterSeconds?: number;
};

export type ActionSuccess<T> = { ok: true; data: T; message?: string };

export type ActionResult<T = null> = ActionSuccess<T> | ActionFailure;

export function success<T>(data: T, message?: string): ActionSuccess<T> {
  return { ok: true, data, message };
}

export function failure(error: string, extra?: Omit<ActionFailure, "ok" | "error">): ActionFailure {
  return { ok: false, error, ...extra };
}
