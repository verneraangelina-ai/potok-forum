"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import { useEffect } from "react";

import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      icon={TriangleAlert}
      title="Не удалось загрузить раздел"
      description={
        <>
          Попробуйте ещё раз. Если ошибка повторяется, проверьте логи сервера.
          {error.digest ? (
            <span className="mt-2 block font-mono text-xs">Код ошибки: {error.digest}</span>
          ) : null}
        </>
      }
      action={
        <Button onClick={reset}>
          <RotateCcw />
          Повторить
        </Button>
      }
    />
  );
}
