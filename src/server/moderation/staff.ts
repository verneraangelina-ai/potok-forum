import "server-only";

import bcrypt from "bcryptjs";

import type { StaffRole } from "@/generated/prisma/enums";
import type { CurrentStaff } from "@/server/auth/staff";
import { prisma } from "@/server/db";
import { ModerationError, writeLog, type Tx } from "@/server/moderation/core";

const BCRYPT_ROUNDS = 12;

/** Нельзя оставить форум без единого активного администратора. */
async function assertAnotherActiveAdmin(tx: Tx, exceptId: number) {
  const admins = await tx.staffUser.count({
    where: { role: "ADMIN", isActive: true, id: { not: exceptId } },
  });
  if (admins === 0) {
    throw new ModerationError("Должен остаться хотя бы один активный администратор.");
  }
}

export async function createStaff(
  staff: CurrentStaff,
  input: { username: string; password: string; role: StaffRole },
) {
  const taken = await prisma.staffUser.findFirst({
    where: { username: { equals: input.username, mode: "insensitive" } },
    select: { id: true },
  });
  if (taken) throw new ModerationError("Такой логин уже занят.");
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  return prisma.$transaction(async (tx) => {
    const user = await tx.staffUser.create({
      data: { username: input.username, passwordHash, role: input.role },
      select: { id: true },
    });
    await writeLog(tx, staff.id, [
      {
        action: "STAFF_CREATE",
        targetType: "STAFF",
        targetId: user.id,
        details: { username: input.username, role: input.role },
      },
    ]);
    return user;
  });
}

export async function changeStaffRole(staff: CurrentStaff, id: number, role: StaffRole) {
  if (id === staff.id) throw new ModerationError("Свою роль изменить нельзя.");
  return prisma.$transaction(async (tx) => {
    const user = await tx.staffUser.findUnique({ where: { id }, select: { role: true } });
    if (!user) throw new ModerationError("Сотрудник не найден.");
    if (user.role === role) return;
    if (user.role === "ADMIN") await assertAnotherActiveAdmin(tx, id);
    await tx.staffUser.update({ where: { id }, data: { role } });
    await writeLog(tx, staff.id, [
      {
        action: "STAFF_ROLE_CHANGE",
        targetType: "STAFF",
        targetId: id,
        details: { from: user.role, to: role },
      },
    ]);
  });
}

export async function setStaffActive(staff: CurrentStaff, id: number, isActive: boolean) {
  if (id === staff.id) throw new ModerationError("Себя деактивировать нельзя.");
  return prisma.$transaction(async (tx) => {
    const user = await tx.staffUser.findUnique({
      where: { id },
      select: { role: true, isActive: true },
    });
    if (!user) throw new ModerationError("Сотрудник не найден.");
    if (user.isActive === isActive) return;
    if (!isActive && user.role === "ADMIN") await assertAnotherActiveAdmin(tx, id);
    await tx.staffUser.update({ where: { id }, data: { isActive } });
    await writeLog(tx, staff.id, [
      {
        action: isActive ? "STAFF_ACTIVATE" : "STAFF_DEACTIVATE",
        targetType: "STAFF",
        targetId: id,
      },
    ]);
  });
}

/** Новый пароль и новая версия сессии: все старые сессии сотрудника перестают работать. */
export async function resetStaffPassword(staff: CurrentStaff, id: number, password: string) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  return prisma.$transaction(async (tx) => {
    const user = await tx.staffUser.findUnique({ where: { id }, select: { id: true } });
    if (!user) throw new ModerationError("Сотрудник не найден.");
    await tx.staffUser.update({
      where: { id },
      data: { passwordHash, sessionVersion: { increment: 1 } },
    });
    await writeLog(tx, staff.id, [
      { action: "STAFF_PASSWORD_RESET", targetType: "STAFF", targetId: id },
    ]);
  });
}
