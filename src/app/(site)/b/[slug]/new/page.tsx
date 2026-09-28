import { ArrowLeft, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeading } from "@/components/page-heading";
import { PostForm } from "@/components/posts/post-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { findActiveBan } from "@/server/bans";
import { maxUploadBytes } from "@/server/env";
import { getAnonIdentityForRead } from "@/server/identity";
import { getBoardBySlug } from "@/server/queries/boards";

export async function generateMetadata({ params }: PageProps<"/b/[slug]/new">): Promise<Metadata> {
  const { slug } = await params;
  const board = await getBoardBySlug(slug);
  return {
    title: board ? `Новый пост — ${board.title}` : "Ветка не найдена",
    robots: { index: false },
  };
}

export default async function NewPostPage({ params }: PageProps<"/b/[slug]/new">) {
  const { slug } = await params;
  const board = await getBoardBySlug(slug);
  if (!board) notFound();

  const identity = await getAnonIdentityForRead();
  const ban = identity.anonId
    ? await findActiveBan({ anonId: identity.anonId, ipHash: identity.ipHash })
    : null;

  return (
    <div className="flex flex-col gap-4">
      <Link
        href={`/b/${board.slug}`}
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {board.title}
      </Link>
      <PageHeading eyebrow={`Ветка «${board.title}»`} title="Новый пост" />
      <div className="rounded-2xl surface p-4 sm:p-6">
        {board.isLocked ? (
          <Alert>
            <Lock />
            <AlertTitle>Ветка закрыта</AlertTitle>
            <AlertDescription>Сейчас в неё нельзя публиковать новые посты.</AlertDescription>
          </Alert>
        ) : (
          <PostForm
            boardSlug={board.slug}
            boardTitle={board.title}
            maxImageBytes={maxUploadBytes()}
            initialBan={ban}
          />
        )}
      </div>
    </div>
  );
}
