import { ArrowLeft, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { CommentsSection } from "@/components/comments/comments-section";
import { PostQuickModeration, RestorePostButton } from "@/components/moderation/quick-moderation";
import { PostView } from "@/components/posts/post-view";
import { CommentsSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { excerpt } from "@/lib/markdown-text";
import type { PostDetail } from "@/lib/types";
import { getCurrentStaff } from "@/server/auth/staff";
import { findActiveBan } from "@/server/bans";
import { getAnonIdentityForRead } from "@/server/identity";
import { getCommentTree } from "@/server/queries/comments";
import { getPostForPage, postUrl } from "@/server/queries/posts";

function parseId(value: string): number | null {
  return /^\d{1,9}$/.test(value) ? Number(value) : null;
}

export async function generateMetadata({
  params,
}: PageProps<"/b/[slug]/p/[id]">): Promise<Metadata> {
  const { id } = await params;
  const postId = parseId(id);
  if (!postId) return { title: "Пост не найден" };
  const result = await getPostForPage(postId, null);
  if (result.status === "not_found") return { title: "Пост не найден" };
  if (result.status === "deleted") return { title: "Пост удалён", robots: { index: false } };
  return {
    title: result.post.title,
    description: excerpt(result.post.body, 160) || undefined,
  };
}

export default async function PostPage({ params, searchParams }: PageProps<"/b/[slug]/p/[id]">) {
  const { slug, id } = await params;
  const postId = parseId(id);
  if (!postId) notFound();

  const [identity, staff] = await Promise.all([getAnonIdentityForRead(), getCurrentStaff()]);
  const result = await getPostForPage(postId, identity.anonId);
  if (result.status === "not_found") notFound();

  // Пост мог быть перенесён в другую ветку — ведём на актуальный адрес.
  const boardSlug = result.status === "ok" ? result.post.board.slug : result.board.slug;
  if (boardSlug !== slug) redirect(postUrl(boardSlug, postId));

  if (result.status === "deleted") {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl surface px-6 py-14 text-center">
        <Trash2 className="size-8 text-muted-foreground" aria-hidden />
        <h1 className="text-lg font-medium">Пост удалён модератором</h1>
        <p className="text-sm text-muted-foreground">Содержимое больше недоступно.</p>
        {staff ? <RestorePostButton postId={result.id} /> : null}
        <Button variant="outline" asChild className="mt-2">
          <Link href={`/b/${result.board.slug}`}>
            <ArrowLeft />
            Вернуться в «{result.board.title}»
          </Link>
        </Button>
      </div>
    );
  }

  const { post } = result;
  const threadParam = (await searchParams).thread;
  const threadId = typeof threadParam === "string" ? parseId(threadParam) : null;

  return (
    <div className="flex flex-col gap-4">
      <Link
        href={`/b/${post.board.slug}`}
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {post.board.title}
      </Link>
      <PostView
        post={post}
        moderation={
          staff ? (
            <PostQuickModeration
              postId={post.id}
              isPinned={post.isPinned}
              isLocked={post.isLocked}
            />
          ) : undefined
        }
      />
      <Suspense fallback={<CommentsSkeleton />}>
        <PostComments post={post} threadId={threadId} identity={identity} canModerate={!!staff} />
      </Suspense>
    </div>
  );
}

async function PostComments({
  post,
  threadId,
  identity,
  canModerate,
}: {
  post: PostDetail;
  threadId: number | null;
  identity: { anonId: string | null; ipHash: string };
  canModerate: boolean;
}) {
  const [tree, ban] = await Promise.all([
    getCommentTree(post.id, threadId ?? undefined),
    identity.anonId ? findActiveBan({ anonId: identity.anonId, ipHash: identity.ipHash }) : null,
  ]);
  return (
    <CommentsSection
      post={post}
      nodes={tree.nodes}
      ban={ban}
      canModerate={canModerate}
      thread={threadId ? { rootId: threadId, parentId: tree.root?.parentId ?? null } : null}
    />
  );
}
