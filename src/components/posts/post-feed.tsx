"use client";

import { Inbox } from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { PostCard } from "@/components/posts/post-card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { NETWORK_ERROR, toastActionError } from "@/lib/client-feedback";
import type { FeedPage } from "@/lib/types";
import type { LoadMoreInput } from "@/lib/validation/public";
import { loadMorePosts } from "@/server/actions/feed";

type PostFeedProps = {
  initial: FeedPage;
  query: Omit<LoadMoreInput, "offset">;
  showBoard?: boolean;
  emptyTitle?: string;
  emptyDescription?: ReactNode;
  emptyAction?: ReactNode;
  canModerate?: boolean;
};

export function PostFeed({
  initial,
  query,
  showBoard = true,
  emptyTitle = "Здесь пока пусто",
  emptyDescription,
  emptyAction,
  canModerate = false,
}: PostFeedProps) {
  const [posts, setPosts] = useState(initial.posts);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  // Смещение считается по полученным с сервера строкам, а не по уникальным:
  // если между загрузками появились новые посты, дубликаты отбрасываются.
  const [offset, setOffset] = useState(initial.posts.length);
  const [isPending, startTransition] = useTransition();

  function loadMore() {
    startTransition(async () => {
      try {
        const result = await loadMorePosts({ ...query, offset });
        if (!result.ok) {
          toastActionError(result);
          return;
        }
        setOffset((value) => value + result.data.posts.length);
        setHasMore(result.data.hasMore);
        setPosts((current) => {
          const seen = new Set(current.map((post) => post.id));
          return [...current, ...result.data.posts.filter((post) => !seen.has(post.id))];
        });
      } catch {
        toast.error(NETWORK_ERROR);
      }
    });
  }

  if (posts.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} showBoard={showBoard} canModerate={canModerate} />
      ))}
      {hasMore ? (
        <Button
          variant="outline"
          size="lg"
          onClick={loadMore}
          disabled={isPending}
          className="mx-auto mt-2 w-full max-w-xs surface"
        >
          {isPending ? <Spinner /> : null}
          {isPending ? "Загружаем…" : "Загрузить ещё"}
        </Button>
      ) : (
        <p className="py-4 text-center eyebrow">Вы дочитали до конца</p>
      )}
    </div>
  );
}
