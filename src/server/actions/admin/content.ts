"use server";

import { revalidatePath } from "next/cache";

import { success, type ActionResult } from "@/lib/action-result";
import { formatCount } from "@/lib/format";
import {
  banAuthorSchema,
  idsSchema,
  idsWithReasonSchema,
  movePostsSchema,
  toggleSchema,
} from "@/lib/validation/admin";
import { banAuthor } from "@/server/moderation/bans";
import {
  deleteComments,
  deletePosts,
  movePosts,
  restoreComments,
  restorePosts,
  setPostsLocked,
  setPostsPinned,
} from "@/server/moderation/content";
import { staffAction } from "@/server/moderation/core";

const POSTS = ["пост", "поста", "постов"] as const;
const COMMENTS = ["комментарий", "комментария", "комментариев"] as const;

function done(message: string): ActionResult {
  // Модерация влияет на публичные страницы и админку — обновляем всё дерево.
  revalidatePath("/", "layout");
  return success(null, message);
}

export async function deletePostsAction(input: unknown) {
  return staffAction("MODERATOR", idsWithReasonSchema, input, async ({ ids, reason }, staff) =>
    done(`Удалено: ${formatCount(await deletePosts(staff, ids, reason), POSTS)}`),
  );
}

export async function restorePostsAction(input: unknown) {
  return staffAction("MODERATOR", idsSchema, input, async ({ ids }, staff) =>
    done(`Восстановлено: ${formatCount(await restorePosts(staff, ids), POSTS)}`),
  );
}

export async function pinPostsAction(input: unknown) {
  return staffAction("MODERATOR", toggleSchema, input, async ({ ids, value }, staff) => {
    const count = await setPostsPinned(staff, ids, value);
    return done(`${value ? "Закреплено" : "Откреплено"}: ${formatCount(count, POSTS)}`);
  });
}

export async function lockPostsAction(input: unknown) {
  return staffAction("MODERATOR", toggleSchema, input, async ({ ids, value }, staff) => {
    const count = await setPostsLocked(staff, ids, value);
    return done(
      `${value ? "Комментарии закрыты" : "Комментарии открыты"}: ${formatCount(count, POSTS)}`,
    );
  });
}

export async function movePostsAction(input: unknown) {
  return staffAction("MODERATOR", movePostsSchema, input, async ({ ids, boardId }, staff) =>
    done(`Перенесено: ${formatCount(await movePosts(staff, ids, boardId), POSTS)}`),
  );
}

export async function deleteCommentsAction(input: unknown) {
  return staffAction("MODERATOR", idsWithReasonSchema, input, async ({ ids, reason }, staff) =>
    done(`Удалено: ${formatCount(await deleteComments(staff, ids, reason), COMMENTS)}`),
  );
}

export async function restoreCommentsAction(input: unknown) {
  return staffAction("MODERATOR", idsSchema, input, async ({ ids }, staff) =>
    done(`Восстановлено: ${formatCount(await restoreComments(staff, ids), COMMENTS)}`),
  );
}

export async function banAuthorAction(input: unknown) {
  return staffAction("MODERATOR", banAuthorSchema, input, async (data, staff) => {
    await banAuthor(staff, data);
    return done(data.deleteContent ? "Автор забанен, контент удалён" : "Автор забанен");
  });
}
