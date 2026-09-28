"use client";

import {
  Ban,
  FileText,
  Flag,
  LayoutDashboard,
  LayoutGrid,
  MessageSquare,
  ScrollText,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import type { StaffRole } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
  badgeKey?: "reports";
};

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Дашборд", icon: LayoutDashboard },
  { href: "/admin/reports", label: "Жалобы", icon: Flag, badgeKey: "reports" },
  { href: "/admin/posts", label: "Посты", icon: FileText },
  { href: "/admin/comments", label: "Комментарии", icon: MessageSquare },
  { href: "/admin/bans", label: "Баны", icon: Ban },
  { href: "/admin/boards", label: "Ветки", icon: LayoutGrid, adminOnly: true },
  { href: "/admin/log", label: "Журнал", icon: ScrollText, adminOnly: true },
  { href: "/admin/staff", label: "Сотрудники", icon: Users, adminOnly: true },
];

type AdminNavProps = {
  role: StaffRole;
  pendingReports: number;
  onNavigate?: () => void;
};

export function AdminNav({ role, pendingReports, onNavigate }: AdminNavProps) {
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || role === "ADMIN");

  return (
    <nav aria-label="Разделы админки" className="flex flex-col gap-0.5">
      {items.map((item) => {
        const active =
          item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        const badge = item.badgeKey === "reports" && pendingReports > 0 ? pendingReports : null;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              active && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {item.label}
            {item.adminOnly ? <span className="sr-only">(только для администраторов)</span> : null}
            {badge ? (
              <span className="ml-auto rounded-full bg-destructive/15 px-1.5 py-0.5 text-[0.7rem] font-medium text-destructive tabular-nums">
                {badge > 99 ? "99+" : badge}
                <span className="sr-only"> в ожидании</span>
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
