"use client";

import { Menu } from "lucide-react";
import { useState } from "react";

import { BoardsNav } from "@/components/layout/boards-nav";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { BoardSummary } from "@/lib/types";

/** На мобильных сайдбар со списком веток превращается в выезжающее меню. */
export function MobileNav({ boards }: { boards: BoardSummary[] }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Открыть меню">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[85vw] max-w-xs gap-0 p-0">
        <SheetHeader className="border-b border-border p-4">
          <SheetTitle asChild>
            <div>
              <Logo />
            </div>
          </SheetTitle>
          <SheetDescription className="sr-only">Навигация по веткам форума</SheetDescription>
        </SheetHeader>
        <div className="overflow-y-auto p-3">
          <BoardsNav boards={boards} onNavigate={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
