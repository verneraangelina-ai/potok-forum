"use client";

import "./globals.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="ru" className="dark">
      <body className="flex min-h-dvh items-center justify-center bg-background p-6 text-foreground">
        <div className="flex max-w-md flex-col items-center gap-3 rounded-2xl surface px-8 py-10 text-center">
          <h1 className="text-lg font-medium">Сайт временно недоступен</h1>
          <p className="text-sm text-muted-foreground">
            Произошла непредвиденная ошибка. Попробуйте обновить страницу.
          </p>
          {error.digest ? (
            <p className="font-mono text-xs text-muted-foreground">Код ошибки: {error.digest}</p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            className="mt-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Повторить
          </button>
        </div>
      </body>
    </html>
  );
}
