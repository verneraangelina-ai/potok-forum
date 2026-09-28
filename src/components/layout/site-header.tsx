import { ShieldCheck } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/layout/logo";
import { MobileNav } from "@/components/layout/mobile-nav";
import { NewPostMenu } from "@/components/layout/new-post-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import type { BoardSummary } from "@/lib/types";
import type { CurrentStaff } from "@/server/auth/staff";

type SiteHeaderProps = {
  boards: BoardSummary[];
  staff: CurrentStaff | null;
};

export function SiteHeader({ boards, staff }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-3 sm:px-6">
        <MobileNav boards={boards} />
        <Logo />
        <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Основная навигация">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/">Лента</Link>
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/boards">Ветки</Link>
          </Button>
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          {staff ? (
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin" title={`Вы вошли как ${staff.username}`}>
                <ShieldCheck />
                <span className="hidden sm:inline">Модерация</span>
              </Link>
            </Button>
          ) : null}
          <NewPostMenu boards={boards} />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
