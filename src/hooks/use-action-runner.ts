"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";

import type { ActionResult } from "@/lib/action-result";
import { NETWORK_ERROR, toastActionError } from "@/lib/client-feedback";

/**
 * Запускает Server Action модерации: показывает уведомление с результатом
 * и возвращает true при успехе. Обновление данных делает сам action (revalidatePath).
 */
export function useActionRunner() {
  const [pending, setPending] = useState(false);

  const run = useCallback(async <T>(action: () => Promise<ActionResult<T>>): Promise<boolean> => {
    setPending(true);
    try {
      const result = await action();
      if (!result.ok) {
        toastActionError(result);
        return false;
      }
      toast.success(result.message ?? "Готово");
      return true;
    } catch {
      toast.error(NETWORK_ERROR);
      return false;
    } finally {
      setPending(false);
    }
  }, []);

  return { run, pending };
}
