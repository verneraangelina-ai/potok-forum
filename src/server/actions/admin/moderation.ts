"use server";

import { revalidatePath } from "next/cache";

import { success, type ActionResult } from "@/lib/action-result";
import { formatCount } from "@/lib/format";
import { createBanSchema, idsSchema, reportDecisionSchema } from "@/lib/validation/admin";
import { createBan, revokeBans } from "@/server/moderation/bans";
import { staffAction } from "@/server/moderation/core";
import { decideReports } from "@/server/moderation/reports";

const BANS = ["бан", "бана", "банов"] as const;
const REPORTS = ["жалоба", "жалобы", "жалоб"] as const;

function done(message: string): ActionResult {
  revalidatePath("/", "layout");
  return success(null, message);
}

export async function decideReportsAction(input: unknown) {
  return staffAction("MODERATOR", reportDecisionSchema, input, async (data, staff) => {
    const { pending } = await decideReports(staff, data);
    const verb =
      data.decision === "reject"
        ? "Отклонено"
        : data.decision === "delete"
          ? "Удалено, принято"
          : "Удалено и забанено, принято";
    return done(`${verb}: ${formatCount(pending, REPORTS)}`);
  });
}

export async function createBanAction(input: unknown) {
  return staffAction("MODERATOR", createBanSchema, input, async (data, staff) => {
    await createBan(staff, data);
    return done("Бан создан");
  });
}

export async function revokeBansAction(input: unknown) {
  return staffAction("MODERATOR", idsSchema, input, async ({ ids }, staff) =>
    done(`Снято: ${formatCount(await revokeBans(staff, ids), BANS)}`),
  );
}
