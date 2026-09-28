import type { ReactNode } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import { requireStaffPage } from "@/server/auth/staff";
import { countPendingReports } from "@/server/queries/admin/dashboard";

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  // Вторая линия защиты после proxy: сессия сверяется с базой (активность, версия сессии).
  const staff = await requireStaffPage();
  const pendingReports = await countPendingReports();

  return (
    <AdminShell
      staff={{ username: staff.username, role: staff.role }}
      pendingReports={pendingReports}
    >
      {children}
    </AdminShell>
  );
}
