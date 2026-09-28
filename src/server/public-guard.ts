import "server-only";

import { failure, type ActionFailure } from "@/lib/action-result";
import { findActiveBan } from "@/server/bans";
import { getAnonIdentity, type AnonIdentity } from "@/server/identity";
import { consumeRateLimit, formatRetryAfter, type RateLimitKind } from "@/server/rate-limit";

export const HONEYPOT_ERROR = "Не удалось отправить форму. Обновите страницу и попробуйте ещё раз.";

/**
 * Общая проверка для всех публичных действий записи: бан, затем лимит частоты
 * по anonId и ipHash. Вызывается после валидации входных данных.
 */
export async function guardPublicWrite(
  kind: RateLimitKind,
): Promise<{ ok: true; identity: AnonIdentity } | ActionFailure> {
  const identity = await getAnonIdentity();

  const ban = await findActiveBan(identity);
  if (ban) {
    return failure("Вы заблокированы и не можете писать на форуме.", { ban });
  }

  const limit = await consumeRateLimit(kind, [`anon:${identity.anonId}`, `ip:${identity.ipHash}`]);
  if (!limit.ok) {
    return failure(`Слишком часто. Попробуйте через ${formatRetryAfter(limit.retryAfterSeconds)}`, {
      retryAfterSeconds: limit.retryAfterSeconds,
    });
  }

  return { ok: true, identity };
}
