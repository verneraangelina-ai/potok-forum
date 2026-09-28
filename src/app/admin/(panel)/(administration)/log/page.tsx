import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { LogView } from "@/components/admin/log-view";
import { ModerationAction } from "@/generated/prisma/enums";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { requireStaffPage } from "@/server/auth/staff";
import { listModerationLog, listStaffOptions } from "@/server/queries/admin/moderation";
import { paramInt, paramString } from "@/server/queries/admin/params";

export const metadata: Metadata = { title: "Журнал" };

const ACTIONS = new Set<string>(Object.values(ModerationAction));

function isModerationAction(value: string | undefined): value is ModerationAction {
  return value !== undefined && ACTIONS.has(value);
}

export default async function AdminLogPage({ searchParams }: PageProps<"/admin/log">) {
  await requireStaffPage("ADMIN");
  const params = await searchParams;
  const actionParam = paramString(params, "action", 40);
  const action = isModerationAction(actionParam) ? actionParam : undefined;

  const [data, staffOptions] = await Promise.all([
    listModerationLog(
      { staffId: paramInt(params, "staff"), action },
      paramInt(params, "page") ?? 1,
      ADMIN_PAGE_SIZE,
    ),
    listStaffOptions(),
  ]);

  return (
    <>
      <AdminPageHeader
        title="Журнал модерации"
        description="Каждое действие сотрудников: кто, что и когда сделал."
      />
      <LogView data={data} staffOptions={staffOptions} />
    </>
  );
}
