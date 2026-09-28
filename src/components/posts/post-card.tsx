"use client";

import { ExternalLink, Lock, MessageSquare, Pin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { RelativeTime } from "@/components/date-time";
import { PostQuickModeration } from "@/components/moderation/quick-moderation";
import { VoteControl } from "@/components/posts/vote-control";
import { ReportButton } from "@/components/report-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCount, COMMENT_FORMS } from "@/lib/format";
import type { PostCardData } from "@/lib/types";

type PostCardProps = {
  post: PostCardData;
  showBoard?: boolean;
  /** Показывать быстрые кнопки модерации (только для вошедших сотрудников). */
  canModerate?: boolean;
};

export function PostCard({ post, showBoard = true, canModerate = false }: PostCardProps) {
  return (
    <article
      className="glow-border rounded-2xl surface p-4 sm:p-5"
      aria-labelledby={`post-${post.id}-title`}
    >
      <header className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
        {showBoard ? (
          <>
            <Link
              href={`/b/${post.board.slug}`}
              className="font-medium text-foreground/90 hover:text-foreground hover:underline"
            >
              {post.board.title}
            </Link>
            <span aria-hidden>·</span>
          </>
        ) : null}
        <span className="max-w-[12rem] truncate">{post.authorName}</span>
        <span aria-hidden>·</span>
        <RelativeTime date={post.createdAt} />
        {post.isPinned ? (
          <Badge variant="secondary" className="ml-1 gap-1">
            <Pin aria-hidden />
            Закреплено
          </Badge>
        ) : null}
        {post.isLocked ? (
          <Badge variant="outline" className="gap-1">
            <Lock aria-hidden />
            Комментарии закрыты
          </Badge>
        ) : null}
      </header>

      <h2
        id={`post-${post.id}-title`}
        className="mt-2 text-base leading-snug font-medium text-balance sm:text-lg"
      >
        <Link
          href={post.url}
          className="hover:underline hover:decoration-foreground/40 hover:underline-offset-4"
        >
          {post.title}
        </Link>
      </h2>

      {post.linkUrl ? (
        <a
          href={post.linkUrl}
          target="_blank"
          rel="nofollow ugc noopener noreferrer"
          className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ExternalLink className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{post.linkHost ?? post.linkUrl}</span>
        </a>
      ) : null}

      {post.imageUrl ? (
        <Link
          href={post.url}
          className="relative mt-3 block aspect-[16/10] max-h-[26rem] w-full overflow-hidden rounded-xl border border-border bg-muted"
          aria-label={`Открыть пост «${post.title}»`}
        >
          <Image
            src={post.imageUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 720px, 100vw"
            className="object-cover transition-transform duration-500 hover:scale-[1.02]"
          />
        </Link>
      ) : post.excerpt ? (
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {post.excerpt}
        </p>
      ) : null}

      <footer className="mt-3 flex flex-wrap items-center gap-1">
        <VoteControl postId={post.id} initialScore={post.score} initialVote={post.myVote} />
        <Button variant="ghost" size="sm" asChild className="text-muted-foreground">
          <Link href={`${post.url}#comments`}>
            <MessageSquare aria-hidden />
            {formatCount(post.commentCount, COMMENT_FORMS)}
          </Link>
        </Button>
        <ReportButton targetType="POST" targetId={post.id} />
        {canModerate ? (
          <div className="ml-auto">
            <PostQuickModeration
              postId={post.id}
              isPinned={post.isPinned}
              isLocked={post.isLocked}
            />
          </div>
        ) : null}
      </footer>
    </article>
  );
}
