import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { PostsView } from "@/components/admin/posts-view";
import { requireStaffPage } from "@/server/auth/staff";
import { listAdminPosts, listBoardOptions, POST_SORTS } from "@/server/queries/admin/content";
import { paramEnum, paramInt, paramString, parseTableParams } from "@/server/queries/admin/params";

export const metadata: Metadata = { title: "Посты" };

export default async function AdminPostsPage({ searchParams }: PageProps<"/admin/posts">) {
  await requireStaffPage();
  const params = await searchParams;
  const table = parseTableParams(params, POST_SORTS, "createdAt");

  const [data, boards, moveTargets] = await Promise.all([
    listAdminPosts({
      ...table,
      status: paramEnum(params, "status", ["active", "deleted", "all"], "active"),
      boardId: paramInt(params, "board"),
      q: paramString(params, "q"),
      anonId: paramString(params, "anonId", 64),
      ipHash: paramString(params, "ipHash", 64),
    }),
    listBoardOptions(true),
    listBoardOptions(false),
  ]);

  return (
    <>
      <AdminPageHeader
        title="Посты"
        description="Все посты форума, включая удалённые. Удаление мягкое — всё можно восстановить."
      />
      <PostsView
        data={data}
        sort={{ id: table.sort, desc: table.dir === "desc" }}
        boards={boards}
        moveTargets={moveTargets}
      />
    </>
  );
}
