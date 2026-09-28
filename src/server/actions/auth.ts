"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { failure, type ActionResult } from "@/lib/action-result";
import { loginSchema, type LoginInput } from "@/lib/validation/admin";
import {
  signStaffSession,
  STAFF_COOKIE_NAME,
  staffCookieOptions,
} from "@/server/auth/session-token";
import { prisma } from "@/server/db";
import { getIpHash } from "@/server/identity";
import {
  formatRetryAfter,
  peekRateLimit,
  penalizeRateLimit,
  resetRateLimit,
} from "@/server/rate-limit";

// Хеш для сравнения, когда пользователя нет: время ответа не выдаёт, существует ли логин.
const DUMMY_HASH = "$2b$12$M3qQmqkiUIB3d9VQiwS8H.R7AsFXSrVSEPo/pPvXTdg3taPLd1yXW";

/** Разрешаем возвращаться только внутрь админки, чтобы параметр next не стал открытым редиректом. */
function safeNext(next: string | undefined): string {
  if (!next || !next.startsWith("/admin") || next.startsWith("//") || next.includes("\n")) {
    return "/admin";
  }
  return next;
}

export async function login(input: LoginInput, next?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return failure("Введите логин и пароль.");
  const { username, password } = parsed.data;

  const ipHash = await getIpHash();
  const limiterKey = `ip:${ipHash}`;
  const limit = await peekRateLimit("login", limiterKey);
  if (!limit.ok) {
    return failure(
      `Слишком много попыток входа. Попробуйте через ${formatRetryAfter(limit.retryAfterSeconds)}`,
      { retryAfterSeconds: limit.retryAfterSeconds },
    );
  }

  const user = await prisma.staffUser.findFirst({
    where: { username: { equals: username, mode: "insensitive" } },
    select: {
      id: true,
      username: true,
      passwordHash: true,
      role: true,
      isActive: true,
      sessionVersion: true,
    },
  });
  const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !passwordOk) {
    await penalizeRateLimit("login", limiterKey);
    return failure("Неверный логин или пароль.");
  }
  if (!user.isActive) {
    return failure("Учётная запись отключена. Обратитесь к администратору.");
  }

  await resetRateLimit("login", limiterKey);
  await prisma.staffUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  const token = await signStaffSession({
    sub: String(user.id),
    role: user.role,
    username: user.username,
    sv: user.sessionVersion,
  });
  (await cookies()).set(STAFF_COOKIE_NAME, token, staffCookieOptions);

  redirect(safeNext(next));
}

export async function logout(): Promise<void> {
  (await cookies()).delete(STAFF_COOKIE_NAME);
  redirect("/admin/login");
}
