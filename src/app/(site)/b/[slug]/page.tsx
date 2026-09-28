import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BoardHeader } from "@/components/boards/board-header";
import { FeedControls } from "@/components/posts/feed-controls";
import { PostCard } from "@/components/posts/post-card";
import { PostFeed } from "@/components/posts/post-feed";
import { FeedListSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import type { FeedSort, TopPeriod } from "@/lib/constants";
import type { BoardDetail } from "@/lib/types";
import { feedParamsSchema } from "@/lib/validation/public";
import { getCurrentStaff } from "@/server/auth/staff";
import { getAnonId } from "@/server/identity";
import { getBoardBySlug } from "@/server/queries/boards";
import { getFeedPage, getPinnedPosts } from "@/server/queries/posts";

export async function generateMetadata({ params }: PageProps<"/b/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const board = await getBoardBySlug(slug);
  if (!board) return { title: "Ветка не найдена" };
  return { title: board.title, description: board.description || undefined };
}

export default async function BoardPage({ params, searchParams }: PageProps<"/b/[slug]">) {
  const { slug } = await params;
  // Проверка до начала стриминга: удалённая или несуществующая ветка отдаёт настоящий 404.
  const board = await getBoardBySlug(slug);
  if (!board) notFound();

  const { sort, t: period } = feedParamsSchema.parse(await searchParams);

  return (
    <div className="flex flex-col gap-4">
      <BoardHeader board={board} />
      <FeedControls basePath={`/b/${board.slug}`} sort={sort} period={period} />
      <Suspense key={`${sort}-${period}`} fallback={<FeedListSkeleton />}>
        <BoardFeed board={board} sort={sort} period={period} />
      </Suspense>
    </div>
  );
}

async function BoardFeed({
  board,
  sort,
  period,
}: {
  board: BoardDetail;
  sort: FeedSort;
  period: TopPeriod;
}) {
  const anonId = await getAnonId();
  const [pinned, page, staff] = await Promise.all([
    getPinnedPosts(board.id, anonId),
    getFeedPage({ boardId: board.id, sort, period, offset: 0, anonId, excludePinned: true }),
    getCurrentStaff(),
  ]);

  return (
    <>
      {pinned.length > 0 ? (
        <section aria-label="Закреплённые посты" className="flex flex-col gap-3">
          {pinned.map((post) => (
            <PostCard key={post.id} post={post} showBoard={false} canModerate={!!staff} />
          ))}
        </section>
      ) : null}

      <PostFeed
        initial={page}
        query={{ boardSlug: board.slug, sort, period }}
        showBoard={false}
        canModerate={!!staff}
        emptyTitle={sort === "top" ? "За этот период постов нет" : "В ветке пока нет постов"}
        emptyDescription={
          board.isLocked
            ? "Ветка закрыта для новых публикаций."
            : "Станьте первым — регистрация не нужна."
        }
        emptyAction={
          board.isLocked ? null : (
            <Button asChild>
              <Link href={`/b/${board.slug}/new`}>
                <Plus />
                Новый пост
              </Link>
            </Button>
          )
        }
      />
    </>
  );
}
