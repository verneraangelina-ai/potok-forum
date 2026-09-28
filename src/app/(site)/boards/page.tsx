import { ArrowRight, LayoutGrid, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { PageHeading } from "@/components/page-heading";
import { formatCount, POST_FORMS } from "@/lib/format";
import { listBoardsWithCounts } from "@/server/queries/boards";

export const metadata: Metadata = { title: "Все ветки" };

export default async function BoardsPage() {
  const boards = await listBoardsWithCounts();

  return (
    <div className="flex flex-col gap-4">
      <PageHeading
        eyebrow="Каталог"
        title="Все ветки"
        description="Выберите тему по душе — у каждой ветки свои правила."
      />
      {boards.length === 0 ? (
        <EmptyState
          icon={LayoutGrid}
          title="Веток пока нет"
          description="Администратор ещё не создал ни одной ветки."
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {boards.map((board) => (
            <li key={board.id}>
              <Link
                href={`/b/${board.slug}`}
                className="group glow-border flex h-full flex-col rounded-2xl surface p-5 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="eyebrow">/b/{board.slug}</p>
                    <h2 className="mt-1 text-lg font-medium">{board.title}</h2>
                  </div>
                  {board.isLocked ? (
                    <Lock
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-label="Только чтение"
                    />
                  ) : null}
                </div>
                {board.description ? (
                  <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                    {board.description}
                  </p>
                ) : null}
                <div className="mt-auto flex items-center justify-between pt-4 text-xs text-muted-foreground">
                  <span>{formatCount(board.postCount, POST_FORMS)}</span>
                  <ArrowRight
                    className="size-4 transition-transform group-hover:translate-x-1"
                    aria-hidden
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
