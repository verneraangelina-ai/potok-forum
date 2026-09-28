"use client";

import { ExternalLink, LogOut, Menu, UserRound } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { AdminNav } from "@/components/admin/admin-nav";
import { LogoMark } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { siteConfig } from "@/config/site";
import type { StaffRole } from "@/generated/prisma/enums";
import { ROLE_LABELS } from "@/lib/constants";
import { logout } from "@/server/actions/auth";

type AdminShellProps = {
  staff: { username: string; role: StaffRole };
  pendingReports: number;
  children: ReactNode;
};

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-2.5">
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className="text-sm display-title tracking-[0.24em]">{siteConfig.name}</span>
        <span className="mt-1 eyebrow text-[0.6rem]">модерация</span>
      </span>
    </Link>
  );
}

/** Каркас админки: боковое меню (на мобильных — выезжающее), шапка с сотрудником и выходом. */
export function AdminShell({ staff, pendingReports, children }: AdminShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-sidebar-border bg-sidebar backdrop-blur-xl lg:flex">
        <div className="flex h-14 items-center border-b border-sidebar-border px-4">
          <Brand />
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <AdminNav role={staff.role} pendingReports={pendingReports} />
        </div>
        <div className="border-t border-sidebar-border p-3">
          <Button variant="ghost" size="sm" asChild className="w-full justify-start">
            <Link href="/" target="_blank">
              <ExternalLink />
              Открыть форум
            </Link>
          </Button>
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border bg-background/80 px-3 backdrop-blur-xl sm:px-6">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Открыть меню">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[85vw] max-w-xs gap-0 p-0">
              <SheetHeader className="border-b border-border p-4">
                <SheetTitle asChild>
                  <div>
                    <Brand />
                  </div>
                </SheetTitle>
                <SheetDescription className="sr-only">Разделы панели модерации</SheetDescription>
              </SheetHeader>
              <div className="p-3">
                <AdminNav
                  role={staff.role}
                  pendingReports={pendingReports}
                  onNavigate={() => setMenuOpen(false)}
                />
              </div>
            </SheetContent>
          </Sheet>
          <div className="lg:hidden">
            <Brand />
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <div className="hidden items-center gap-2 text-sm sm:flex">
              <UserRound className="size-4 text-muted-foreground" aria-hidden />
              <span className="font-medium">{staff.username}</span>
              <Badge variant={staff.role === "ADMIN" ? "default" : "secondary"}>
                {ROLE_LABELS[staff.role]}
              </Badge>
            </div>
            <ThemeToggle />
            <form action={logout}>
              <Button type="submit" variant="outline" size="sm">
                <LogOut />
                <span className="hidden sm:inline">Выйти</span>
              </Button>
            </form>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-6 sm:py-6">{children}</main>
      </div>
    </div>
  );
}
