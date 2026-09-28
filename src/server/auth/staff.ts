import "server-only";

import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import type { StaffRole } from "@/generated/prisma/enums";
import { failure, type ActionFailure } from "@/lib/action-result";
import { STAFF_COOKIE_NAME, verifyStaffSession } from "@/server/auth/session-token";
import { prisma } from "@/server/db";

export type CurrentStaff = { id: number; username: string; role: StaffRole };

/** ADMIN может всё, что может MODERATOR. */
export function hasRole(staff: CurrentStaff, required: StaffRole): boolean {
  return required === "MODERATOR" || staff.role === "ADMIN";
}

/**
 * Текущий сотрудник. JWT проверяется подписью, а затем сверяется с базой:
 * деактивированные сотрудники и сессии до сброса пароля не проходят.
 * Результат кэшируется на время одного запроса.
 */
export const getCurrentStaff = cache(async (): Promise<CurrentStaff | null> => {
  const token = (await cookies()).get(STAFF_COOKIE_NAME)?.value;
  const payload = await verifyStaffSession(token);
  if (!payload) return null;

  const user = await prisma.staffUser.findUnique({
    where: { id: Number(payload.sub) },
    select: { id: true, username: true, role: true, isActive: true, sessionVersion: true },
  });
  if (!user || !user.isActive || user.sessionVersion !== payload.sv) return null;
  return { id: user.id, username: user.username, role: user.role };
});

/** Для серверных компонентов админки: без сессии — на страницу входа, без прав — 404. */
export async function requireStaffPage(role: StaffRole = "MODERATOR"): Promise<CurrentStaff> {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");
  if (!hasRole(staff, role)) notFound();
  return staff;
}

/** Для Server Actions: возвращает сотрудника или готовую ошибку. */
export async function authorizeStaff(
  role: StaffRole = "MODERATOR",
): Promise<{ ok: true; staff: CurrentStaff } | ActionFailure> {
  const staff = await getCurrentStaff();
  if (!staff) return failure("Сессия истекла. Войдите заново.");
  if (!hasRole(staff, role)) return failure("Недостаточно прав для этого действия.");
  return { ok: true, staff };
}
