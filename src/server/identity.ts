import "server-only";

import { createHash, randomUUID } from "node:crypto";

import { cookies, headers } from "next/headers";

import { ANON_COOKIE_NAME, anonCookieOptions, isValidAnonId } from "@/lib/anon-cookie";
import { serverEnv } from "@/server/env";

export type AnonIdentity = { anonId: string; ipHash: string };

/** IP клиента из x-forwarded-for / x-real-ip. В открытом виде нигде не сохраняется. */
export async function getClientIp(): Promise<string> {
  const headerList = await headers();
  const forwarded = headerList.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  if (first) return first;
  const realIp = headerList.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export function hashIp(ip: string): string {
  return createHash("sha256").update(`${ip}${serverEnv().IP_HASH_SALT}`).digest("hex");
}

export async function getIpHash(): Promise<string> {
  return hashIp(await getClientIp());
}

/** anonId текущего посетителя для чтения (серверные компоненты). Cookie ставит proxy. */
export async function getAnonId(): Promise<string | null> {
  const value = (await cookies()).get(ANON_COOKIE_NAME)?.value;
  return isValidAnonId(value) ? value : null;
}

/** anonId и ipHash для серверных компонентов (например, чтобы заранее показать бан). */
export async function getAnonIdentityForRead(): Promise<{ anonId: string | null; ipHash: string }> {
  const [anonId, ipHash] = await Promise.all([getAnonId(), getIpHash()]);
  return { anonId, ipHash };
}

/**
 * Идентификатор для действий записи. Если cookie нет (например, запрос пришёл в обход
 * proxy), он создаётся здесь — Server Actions имеют право ставить cookie.
 */
export async function getAnonIdentity(): Promise<AnonIdentity> {
  const cookieStore = await cookies();
  let anonId = cookieStore.get(ANON_COOKIE_NAME)?.value;
  if (!isValidAnonId(anonId)) {
    anonId = randomUUID();
    cookieStore.set(ANON_COOKIE_NAME, anonId, anonCookieOptions);
  }
  return { anonId, ipHash: await getIpHash() };
}
