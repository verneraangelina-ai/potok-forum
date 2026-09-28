"use client";

import { Flame, LayoutGrid, Lock } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import type { BoardSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

type BoardsNavProps = {
  boards: BoardSummary[];
  onNavigate?: () => void;
};

function NavLink({
  href,
  active,
  onNavigate,
  children,
}: {
  href: string;
  active: boolean;
  onNavigate?: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
        active && "bg-accent font-medium text-foreground",
      )}
    >
      {children}
    </Link>
  );
}

export function BoardsNav({ boards, onNavigate }: BoardsNavProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Ветки" className="flex flex-col gap-0.5">
      <NavLink href="/" active={pathname === "/"} onNavigate={onNavigate}>
        <Flame className="size-4" aria-hidden />
        Общая лента
      </NavLink>
      <NavLink href="/boards" active={pathname === "/boards"} onNavigate={onNavigate}>
        <LayoutGrid className="size-4" aria-hidden />
        Все ветки
      </NavLink>
      <div className="mt-3 mb-1 px-2.5 eyebrow">Ветки</div>
      {boards.map((board) => {
        const href = `/b/${board.slug}`;
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <NavLink key={board.id} href={href} active={active} onNavigate={onNavigate}>
            <span
              aria-hidden
              className="flex size-5 shrink-0 items-center justify-center rounded-md border border-border text-[0.625rem] font-medium uppercase"
            >
              {board.title.slice(0, 1)}
            </span>
            <span className="truncate">{board.title}</span>
            {board.isLocked ? (
              <Lock className="ml-auto size-3.5 shrink-0" aria-label="Только чтение" />
            ) : null}
          </NavLink>
        );
      })}
      {boards.length === 0 ? (
        <p className="px-2.5 py-2 text-sm text-muted-foreground">Веток пока нет.</p>
      ) : null}
    </nav>
  );
}
