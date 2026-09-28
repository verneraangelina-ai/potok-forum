import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { CommentsView } from "@/components/admin/comments-view";
import { requireStaffPage } from "@/server/auth/staff";
import { COMMENT_SORTS, listAdminComments, listBoardOptions } from "@/server/queries/admin/content";
import { paramEnum, paramInt, paramString, parseTableParams } from "@/server/queries/admin/params";

export const metadata: Metadata = { title: "Комментарии" };

export default async function AdminCommentsPage({ searchParams }: PageProps<"/admin/comments">) {
  await requireStaffPage();
  const params = await searchParams;
  const table = parseTableParams(params, COMMENT_SORTS, "createdAt");

  const [data, boards] = await Promise.all([
    listAdminComments({
      ...table,
      status: paramEnum(params, "status", ["active", "deleted", "all"], "active"),
      boardId: paramInt(params, "board"),
      postId: paramInt(params, "post"),
      q: paramString(params, "q"),
      anonId: paramString(params, "anonId", 64),
      ipHash: paramString(params, "ipHash", 64),
    }),
    listBoardOptions(true),
  ]);

  return (
    <>
      <AdminPageHeader
        title="Комментарии"
        description="Все комментарии со ссылками на контекст. Удалённые с ответами остаются в дереве как «[удалено модератором]»."
      />
      <CommentsView
        data={data}
        sort={{ id: table.sort, desc: table.dir === "desc" }}
        boards={boards}
      />
    </>
  );
}
