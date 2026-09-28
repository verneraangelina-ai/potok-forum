import { ArrowRight, Ban, FileText, Flag, MessageSquare, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ActivityChart } from "@/components/admin/activity-chart";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ReportStatusBadge } from "@/components/admin/status-badges";
import { RelativeTime } from "@/components/date-time";
import { Button } from "@/components/ui/button";
import { REPORT_REASON_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { requireStaffPage } from "@/server/auth/staff";
import {
  getActivity30Days,
  getDashboardStats,
  getRecentReports,
} from "@/server/queries/admin/dashboard";

export const metadata: Metadata = { title: "Дашборд" };

function StatTile({
  label,
  value,
  icon: Icon,
  href,
  highlight,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  href: string;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className="group glow-border flex flex-col gap-3 rounded-2xl surface p-4 transition-colors sm:p-5"
    >
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="eyebrow">{label}</span>
        <Icon className="size-4" aria-hidden />
      </div>
      <span
        className={cn(
          "text-3xl font-extralight tracking-tight tabular-nums sm:text-4xl",
          highlight && value > 0 && "text-destructive",
        )}
      >
        {value.toLocaleString("ru-RU")}
      </span>
    </Link>
  );
}

export default async function DashboardPage() {
  await requireStaffPage();
  const [stats, activity, reports] = await Promise.all([
    getDashboardStats(),
    getActivity30Days(),
    getRecentReports(5),
  ]);

  return (
    <>
      <AdminPageHeader title="Дашборд" description="Что происходит на форуме прямо сейчас." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Посты за 24 ч"
          value={stats.posts24h}
          icon={FileText}
          href="/admin/posts"
        />
        <StatTile
          label="Комментарии за 24 ч"
          value={stats.comments24h}
          icon={MessageSquare}
          href="/admin/comments"
        />
        <StatTile
          label="Жалобы в ожидании"
          value={stats.pendingReports}
          icon={Flag}
          href="/admin/reports"
          highlight
        />
        <StatTile label="Активные баны" value={stats.activeBans} icon={Ban} href="/admin/bans" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <ActivityChart data={activity} />

        <section className="rounded-2xl surface p-4 sm:p-5" aria-labelledby="recent-reports">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id="recent-reports" className="font-medium">
              Последние жалобы
            </h2>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/reports">
                Очередь
                <ArrowRight />
              </Link>
            </Button>
          </div>
          {reports.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Жалоб пока не было.</p>
          ) : (
            <ul className="divide-y divide-border">
              {reports.map((report) => (
                <li key={report.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      {report.targetType === "POST" ? "Пост" : "Комментарий"} ·{" "}
                      {REPORT_REASON_LABELS[report.reason]}
                    </span>
                    <ReportStatusBadge status={report.status} />
                  </div>
                  {report.href ? (
                    <Link
                      href={report.href}
                      target="_blank"
                      className="mt-1 line-clamp-2 text-sm hover:underline"
                    >
                      {report.preview || "—"}
                    </Link>
                  ) : (
                    <p className="mt-1 line-clamp-2 text-sm">{report.preview || "—"}</p>
                  )}
                  <RelativeTime date={report.createdAt} className="text-xs text-muted-foreground" />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
