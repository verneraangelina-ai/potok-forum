"use client";

import { toast } from "sonner";

import type { ActionFailure } from "@/lib/action-result";
import { formatBanExpiry } from "@/lib/format";

/** Единый показ ошибок Server Actions в уведомлениях, с отдельным текстом для бана. */
export function toastActionError(result: ActionFailure) {
  if (result.ban) {
    toast.error("Вы заблокированы", {
      description: `Причина: ${result.ban.reason}. Срок: ${formatBanExpiry(result.ban.expiresAt)}.`,
      duration: 10_000,
    });
    return;
  }
  toast.error(result.error);
}

export const NETWORK_ERROR =
  "Не удалось связаться с сервером. Проверьте соединение и попробуйте ещё раз.";
