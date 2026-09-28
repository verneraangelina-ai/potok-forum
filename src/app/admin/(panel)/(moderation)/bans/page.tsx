import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { BansView, CreateBanButton } from "@/components/admin/bans-view";
import { ADMIN_PAGE_SIZE } from "@/lib/constants";
import { requireStaffPage } from "@/server/auth/staff";
import { listBans } from "@/server/queries/admin/moderation";
import { paramEnum, paramInt, paramString } from "@/server/queries/admin/params";

export const metadata: Metadata = { title: "Баны" };

export default async function AdminBansPage({ searchParams }: PageProps<"/admin/bans">) {
  await requireStaffPage();
  const params = await searchParams;
  const data = await listBans(
    paramEnum(params, "state", ["active", "expired", "revoked", "all"], "active"),
    paramInt(params, "page") ?? 1,
    ADMIN_PAGE_SIZE,
    paramString(params, "q", 64),
  );

  return (
    <>
      <AdminPageHeader
        title="Баны"
        description="Забаненный видит причину и срок бана при любой попытке написать, проголосовать или пожаловаться."
        actions={<CreateBanButton />}
      />
      <BansView data={data} />
    </>
  );
}
