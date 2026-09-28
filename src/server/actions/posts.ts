"use server";

import { revalidatePath } from "next/cache";

import { siteConfig } from "@/config/site";
import { failure, success, type ActionResult } from "@/lib/action-result";
import { makeCreatePostSchema } from "@/lib/validation/public";
import { formFile, formString, validationFailure } from "@/server/action-helpers";
import { prisma } from "@/server/db";
import { maxUploadBytes } from "@/server/env";
import { guardPublicWrite, HONEYPOT_ERROR } from "@/server/public-guard";
import { postUrl } from "@/server/queries/posts";
import { ImageUploadError, inspectImage, storeImage, type InspectedImage } from "@/server/uploads";

/** Создание поста. Принимает FormData, потому что в форме может быть файл. */
export async function createPost(formData: FormData): Promise<ActionResult<{ url: string }>> {
  const parsed = makeCreatePostSchema(maxUploadBytes()).safeParse({
    boardSlug: formString(formData, "boardSlug"),
    title: formString(formData, "title") ?? "",
    body: formString(formData, "body") ?? "",
    attachment: formString(formData, "attachment") ?? "none",
    linkUrl: formString(formData, "linkUrl"),
    image: formFile(formData, "image"),
    authorName: formString(formData, "authorName"),
    website: formString(formData, "website"),
  });
  if (!parsed.success) return validationFailure(parsed.error);
  const data = parsed.data;
  if (data.website) return failure(HONEYPOT_ERROR);

  const board = await prisma.board.findFirst({
    where: { slug: data.boardSlug, deletedAt: null },
    select: { id: true, slug: true, isLocked: true },
  });
  if (!board) return failure("Ветка не найдена.");
  if (board.isLocked) return failure("Ветка закрыта: новые посты в ней публиковать нельзя.");

  // Формат картинки проверяем до списания лимита: ошибка в файле не должна стоить минуту ожидания.
  let inspected: InspectedImage | null = null;
  if (data.attachment === "image" && data.image) {
    try {
      inspected = await inspectImage(data.image);
    } catch (error) {
      if (error instanceof ImageUploadError) {
        return failure(error.message, { fieldErrors: { image: [error.message] } });
      }
      throw error;
    }
  }

  const guard = await guardPublicWrite("post");
  if (!guard.ok) return guard;
  const { anonId, ipHash } = guard.identity;

  let imageUrl: string | null = null;
  if (inspected) {
    try {
      imageUrl = await storeImage(inspected);
    } catch (error) {
      if (error instanceof ImageUploadError) {
        return failure(error.message, { fieldErrors: { image: [error.message] } });
      }
      throw error;
    }
  }

  const post = await prisma.post.create({
    data: {
      boardId: board.id,
      title: data.title,
      body: data.body,
      imageUrl,
      linkUrl: data.attachment === "link" ? (data.linkUrl ?? null) : null,
      authorName: data.authorName || siteConfig.defaultAuthorName,
      anonId,
      ipHash,
    },
    select: { id: true },
  });

  revalidatePath("/");
  revalidatePath(`/b/${board.slug}`);
  return success({ url: postUrl(board.slug, post.id) });
}
