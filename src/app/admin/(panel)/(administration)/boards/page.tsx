import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { BoardsView } from "@/components/admin/boards-view";
import { requireStaffPage } from "@/server/auth/staff";
import { listAdminBoards } from "@/server/queries/admin/moderation";

export const metadata: Metadata = { title: "Ветки" };

export default async function AdminBoardsPage() {
  await requireStaffPage("ADMIN");
  const boards = await listAdminBoards();
  // При любом изменении данных с сервера локальный порядок сбрасывается.
  const version = JSON.stringify(boards);

  return (
    <>
      <AdminPageHeader
        title="Ветки"
        description="Удаление ветки скрывает её вместе со всеми постами; восстановление возвращает всё обратно."
      />
      <BoardsView key={version} boards={boards} />
    </>
  );
}
