import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { PendingReports, ReportHistory, ReportsTabs } from "@/components/admin/reports-view";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { requireStaffPage } from "@/server/auth/staff";
import { listPendingReportGroups, listReportHistory } from "@/server/queries/admin/moderation";
import { paramEnum, paramInt } from "@/server/queries/admin/params";

export const metadata: Metadata = { title: "Жалобы" };

export default async function AdminReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  await requireStaffPage();
  const params = await searchParams;
  const status = paramEnum(params, "status", ["pending", "resolved", "rejected"], "pending");
  const page = paramInt(params, "page") ?? 1;

  return (
    <>
      <AdminPageHeader
        title="Жалобы"
        description="Жалобы на один и тот же объект собраны в одну карточку: решение принимается сразу по всем."
        actions={<ReportsTabs />}
      />
      {status === "pending" ? (
        <PendingReports groups={await listPendingReportGroups()} />
      ) : (
        <ReportHistory
          data={await listReportHistory(
            status === "resolved" ? "RESOLVED" : "REJECTED",
            page,
            ADMIN_PAGE_SIZE,
          )}
        />
      )}
    </>
  );
}
