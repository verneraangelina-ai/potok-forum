import { Lock, Plus } from "lucide-react";
import Link from "next/link";

import { BoardRules } from "@/components/boards/board-rules";
import { Markdown } from "@/components/markdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { BoardDetail } from "@/lib/types";

/** Шапка ветки: описание, правила и кнопка «Новый пост» (скрыта в закрытой ветке). */
export function BoardHeader({ board }: { board: BoardDetail }) {
  return (
    <section className="glow-border rounded-2xl surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-1 eyebrow">Ветка · /b/{board.slug}</p>
          <h1 className="text-2xl display-title sm:text-3xl">{board.title}</h1>
          {board.description ? (
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{board.description}</p>
          ) : null}
          {board.isLocked ? (
            <Badge variant="outline" className="mt-3 gap-1">
              <Lock aria-hidden />
              Только чтение — новые посты и комментарии закрыты
            </Badge>
          ) : null}
        </div>
        {!board.isLocked ? (
          <Button asChild>
            <Link href={`/b/${board.slug}/new`}>
              <Plus />
              Новый пост
            </Link>
          </Button>
        ) : null}
      </div>
      {board.rules.trim() ? (
        <BoardRules>
          <Markdown>{board.rules}</Markdown>
        </BoardRules>
      ) : null}
    </section>
  );
}
