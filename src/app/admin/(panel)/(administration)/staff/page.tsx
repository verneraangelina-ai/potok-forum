import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { StaffView } from "@/components/admin/staff-view";
import { requireStaffPage } from "@/server/auth/staff";
import { listStaff } from "@/server/queries/admin/moderation";

export const metadata: Metadata = { title: "Сотрудники" };

export default async function AdminStaffPage() {
  const current = await requireStaffPage("ADMIN");
  const staff = await listStaff(current.id);

  return (
    <>
      <AdminPageHeader
        title="Сотрудники"
        description="Создание модераторов, смена ролей, деактивация и сброс паролей."
      />
      <StaffView staff={staff} />
    </>
  );
}
