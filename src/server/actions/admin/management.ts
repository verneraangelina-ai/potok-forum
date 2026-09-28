"use server";

import { revalidatePath } from "next/cache";

import { success, type ActionResult } from "@/lib/action-result";
import {
  boardFormSchema,
  boardUpdateSchema,
  createStaffSchema,
  idWithReasonSchema,
  idWithValueSchema,
  reorderBoardsSchema,
  singleIdSchema,
  staffActiveSchema,
  staffPasswordSchema,
  staffRoleSchema,
} from "@/lib/validation/admin";
import {
  createBoard,
  deleteBoard,
  reorderBoards,
  restoreBoard,
  setBoardLocked,
  updateBoard,
} from "@/server/moderation/boards";
import { staffAction } from "@/server/moderation/core";
import {
  changeStaffRole,
  createStaff,
  resetStaffPassword,
  setStaffActive,
} from "@/server/moderation/staff";

function done(message: string): ActionResult {
  revalidatePath("/", "layout");
  return success(null, message);
}

/* Ветки — только ADMIN */

export async function createBoardAction(input: unknown) {
  return staffAction("ADMIN", boardFormSchema, input, async (data, staff) => {
    const board = await createBoard(staff, data);
    return done(`Ветка /b/${board.slug} создана`);
  });
}

export async function updateBoardAction(input: unknown) {
  return staffAction("ADMIN", boardUpdateSchema, input, async ({ id, ...data }, staff) => {
    await updateBoard(staff, id, data);
    return done("Ветка сохранена");
  });
}

export async function reorderBoardsAction(input: unknown) {
  return staffAction("ADMIN", reorderBoardsSchema, input, async ({ ids }, staff) => {
    await reorderBoards(staff, ids);
    return done("Порядок веток сохранён");
  });
}

export async function lockBoardAction(input: unknown) {
  return staffAction("ADMIN", idWithValueSchema, input, async ({ id, value }, staff) => {
    await setBoardLocked(staff, id, value);
    return done(value ? "Ветка закрыта на запись" : "Ветка открыта для записи");
  });
}

export async function deleteBoardAction(input: unknown) {
  return staffAction("ADMIN", idWithReasonSchema, input, async ({ id, reason }, staff) => {
    await deleteBoard(staff, id, reason);
    return done("Ветка и её посты скрыты");
  });
}

export async function restoreBoardAction(input: unknown) {
  return staffAction("ADMIN", singleIdSchema, input, async ({ id }, staff) => {
    await restoreBoard(staff, id);
    return done("Ветка восстановлена вместе с постами");
  });
}

/* Сотрудники — только ADMIN */

export async function createStaffAction(input: unknown) {
  return staffAction("ADMIN", createStaffSchema, input, async (data, staff) => {
    await createStaff(staff, data);
    return done(`Сотрудник «${data.username}» создан`);
  });
}

export async function changeStaffRoleAction(input: unknown) {
  return staffAction("ADMIN", staffRoleSchema, input, async ({ id, role }, staff) => {
    await changeStaffRole(staff, id, role);
    return done("Роль изменена");
  });
}

export async function setStaffActiveAction(input: unknown) {
  return staffAction("ADMIN", staffActiveSchema, input, async ({ id, isActive }, staff) => {
    await setStaffActive(staff, id, isActive);
    return done(isActive ? "Сотрудник активирован" : "Сотрудник деактивирован");
  });
}

export async function resetStaffPasswordAction(input: unknown) {
  return staffAction("ADMIN", staffPasswordSchema, input, async ({ id, password }, staff) => {
    await resetStaffPassword(staff, id, password);
    return done("Пароль изменён, старые сессии сотрудника завершены");
  });
}
