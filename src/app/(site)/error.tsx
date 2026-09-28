"use client";

import { Home, RotateCcw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";

export default function SiteError({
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
      title="Что-то пошло не так"
      description={
        <>
          Страницу не удалось загрузить. Попробуйте ещё раз — если ошибка повторится, зайдите позже.
          {error.digest ? (
            <span className="mt-2 block font-mono text-xs">Код ошибки: {error.digest}</span>
          ) : null}
        </>
      }
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={reset}>
            <RotateCcw />
            Повторить
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">
              <Home />
              На главную
            </Link>
          </Button>
        </div>
      }
    />
  );
}
