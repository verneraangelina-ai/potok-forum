import { ExternalLink, Lock, MessageSquare, Pin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { RelativeTime } from "@/components/date-time";
import { Markdown } from "@/components/markdown";
import { VoteControl } from "@/components/posts/vote-control";
import { ReportButton } from "@/components/report-dialog";
import { Badge } from "@/components/ui/badge";
import { COMMENT_FORMS, formatCount } from "@/lib/format";
import type { PostDetail } from "@/lib/types";

/** Полное содержимое поста на его странице. */
export function PostView({ post, moderation }: { post: PostDetail; moderation?: ReactNode }) {
  return (
    <article className="rounded-2xl surface p-5 sm:p-7" aria-labelledby="post-title">
      <header className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
        <Link
          href={`/b/${post.board.slug}`}
          className="font-medium text-foreground/90 hover:text-foreground hover:underline"
        >
          {post.board.title}
        </Link>
        <span aria-hidden>·</span>
        <span className="max-w-[14rem] truncate">{post.authorName}</span>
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

      <h1
        id="post-title"
        className="mt-3 text-2xl leading-tight font-light tracking-tight text-balance sm:text-3xl"
      >
        {post.title}
      </h1>

      {post.linkUrl ? (
        <a
          href={post.linkUrl}
          target="_blank"
          rel="nofollow ugc noopener noreferrer"
          className="mt-4 flex items-center gap-3 rounded-xl border border-border px-4 py-3 text-sm transition-colors hover:bg-accent"
        >
          <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="min-w-0">
            <span className="block truncate font-medium">{post.linkHost ?? "Внешняя ссылка"}</span>
            <span className="block truncate text-xs text-muted-foreground">{post.linkUrl}</span>
          </span>
        </a>
      ) : null}

      {post.imageUrl ? (
        <a
          href={post.imageUrl}
          target="_blank"
          rel="noopener"
          className="mt-4 block overflow-hidden rounded-xl border border-border bg-muted"
          aria-label="Открыть картинку в полном размере"
        >
          <Image
            src={post.imageUrl}
            alt=""
            width={2000}
            height={2000}
            sizes="(min-width: 1024px) 760px, 100vw"
            className="mx-auto h-auto max-h-[80vh] w-auto max-w-full object-contain"
            priority
          />
        </a>
      ) : null}

      {post.body ? <Markdown className="mt-4">{post.body}</Markdown> : null}

      <footer className="mt-5 flex flex-wrap items-center gap-1 border-t border-border pt-3">
        <VoteControl postId={post.id} initialScore={post.score} initialVote={post.myVote} />
        <a
          href="#comments"
          className="inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[0.8rem] text-muted-foreground hover:text-foreground"
        >
          <MessageSquare className="size-3.5" aria-hidden />
          {formatCount(post.commentCount, COMMENT_FORMS)}
        </a>
        <ReportButton targetType="POST" targetId={post.id} />
        {moderation ? <div className="ml-auto">{moderation}</div> : null}
      </footer>
    </article>
  );
}
