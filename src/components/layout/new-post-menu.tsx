"use client";

import { ChevronDown, Lock, Plus } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { BoardSummary } from "@/lib/types";

/** Кнопка «Новый пост» в шапке: сначала выбирается ветка. */
export function NewPostMenu({ boards }: { boards: BoardSummary[] }) {
  const openBoards = boards.filter((board) => !board.isLocked);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" className="gap-1.5" disabled={openBoards.length === 0}>
          <Plus />
          <span className="hidden sm:inline">Новый пост</span>
          <ChevronDown className="hidden opacity-60 sm:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>В какую ветку?</DropdownMenuLabel>
        {boards.map((board) =>
          board.isLocked ? (
            <DropdownMenuItem key={board.id} disabled>
              {board.title}
              <Lock className="ml-auto" />
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem key={board.id} asChild>
              <Link href={`/b/${board.slug}/new`}>{board.title}</Link>
            </DropdownMenuItem>
          ),
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
