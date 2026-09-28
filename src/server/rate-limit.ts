import "server-only";

import { RateLimiterPostgres, RateLimiterRes } from "rate-limiter-flexible";

import { pgPool } from "@/server/db";

/** Лимиты: points действий за duration секунд. */
const LIMITS = {
  post: { points: 1, duration: 60 },
  comment: { points: 1, duration: 15 },
  report: { points: 10, duration: 60 * 60 },
  vote: { points: 60, duration: 60 },
  login: { points: 5, duration: 15 * 60 },
} as const;

export type RateLimitKind = keyof typeof LIMITS;

type LimiterGlobals = { rateLimiters?: Partial<Record<RateLimitKind, RateLimiterPostgres>> };
const globalForLimiters = globalThis as typeof globalThis & LimiterGlobals;
const limiters = (globalForLimiters.rateLimiters ??= {});

function getLimiter(kind: RateLimitKind): RateLimiterPostgres {
  const existing = limiters[kind];
  if (existing) return existing;
  const limiter = new RateLimiterPostgres({
    storeClient: pgPool,
    storeType: "pool",
    // Таблица создаётся миграцией Prisma (модель RateLimit), поэтому библиотека её не создаёт.
    tableName: "rate_limits",
    tableCreated: true,
    keyPrefix: `rl_${kind}`,
    points: LIMITS[kind].points,
    duration: LIMITS[kind].duration,
  });
  limiters[kind] = limiter;
  return limiter;
}

export type RateLimitCheck = { ok: true } | { ok: false; retryAfterSeconds: number };

function toRetry(res: RateLimiterRes): RateLimitCheck {
  return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil(res.msBeforeNext / 1000)) };
}

/** Списывает одно действие со всех ключей (anonId и ipHash). Превышение любого — отказ. */
export async function consumeRateLimit(
  kind: RateLimitKind,
  keys: string[],
): Promise<RateLimitCheck> {
  const limiter = getLimiter(kind);
  try {
    await Promise.all(keys.map((key) => limiter.consume(key)));
    return { ok: true };
  } catch (error) {
    if (error instanceof RateLimiterRes) return toRetry(error);
    throw error;
  }
}

/** Проверяет, не исчерпан ли лимит, ничего не списывая (для входа в админку). */
export async function peekRateLimit(kind: RateLimitKind, key: string): Promise<RateLimitCheck> {
  const res = await getLimiter(kind).get(key);
  if (res && res.consumedPoints >= LIMITS[kind].points) return toRetry(res);
  return { ok: true };
}

export async function penalizeRateLimit(kind: RateLimitKind, key: string): Promise<void> {
  try {
    await getLimiter(kind).consume(key);
  } catch (error) {
    if (!(error instanceof RateLimiterRes)) throw error;
  }
}

export async function resetRateLimit(kind: RateLimitKind, key: string): Promise<void> {
  await getLimiter(kind).delete(key);
}

export function formatRetryAfter(seconds: number): string {
  if (seconds < 60) return `${seconds} сек.`;
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} мин.`;
}
