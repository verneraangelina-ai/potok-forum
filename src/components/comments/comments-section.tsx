import { ArrowLeft, ArrowUp, Lock, MessagesSquare } from "lucide-react";
import Link from "next/link";

import { CommentForm } from "@/components/comments/comment-form";
import { CommentTree } from "@/components/comments/comment-tree";
import { BanNotice } from "@/components/forms/ban-notice";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { BanNotice as BanNoticeData } from "@/lib/action-result";
import type { CommentNodeData, PostDetail } from "@/lib/types";

type CommentsSectionProps = {
  post: PostDetail;
  nodes: CommentNodeData[];
  ban: BanNoticeData | null;
  /** Режим «ветки»: показывается только поддерево одного комментария. */
  thread: { rootId: number; parentId: number | null } | null;
  canModerate: boolean;
};

export function CommentsSection({ post, nodes, ban, thread, canModerate }: CommentsSectionProps) {
  const readOnly = post.boardIsLocked || post.isLocked;
  const canReply = !readOnly && !ban;

  return (
    <section
      id="comments"
      className="scroll-mt-20 rounded-2xl surface p-4 sm:p-6"
      aria-labelledby="comments-title"
    >
      <h2 id="comments-title" className="flex items-baseline gap-2 text-lg font-medium">
        Комментарии
        <span className="text-sm font-normal text-muted-foreground tabular-nums">
          {post.commentCount}
        </span>
      </h2>

      {thread ? (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link
            href={`${post.url}#comments`}
            className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Все комментарии
          </Link>
          {thread.parentId ? (
            <Link
              href={`${post.url}?thread=${thread.parentId}#comments`}
              className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
            >
              <ArrowUp className="size-4" aria-hidden />
              Родительский комментарий
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="mt-4">
          {post.boardIsLocked ? (
            <Alert>
              <Lock />
              <AlertTitle>Ветка закрыта</AlertTitle>
              <AlertDescription>Сейчас она доступна только для чтения.</AlertDescription>
            </Alert>
          ) : post.isLocked ? (
            <Alert>
              <Lock />
              <AlertTitle>Комментарии закрыты</AlertTitle>
              <AlertDescription>Модератор закрыл обсуждение этого поста.</AlertDescription>
            </Alert>
          ) : ban ? (
            <BanNotice ban={ban} />
          ) : (
            <CommentForm postId={post.id} />
          )}
        </div>
      )}

      <div className="mt-6">
        {nodes.length > 0 ? (
          <CommentTree
            nodes={nodes}
            context={{ postId: post.id, postUrl: post.url, canReply, canModerate }}
          />
        ) : thread ? (
          <p className="text-sm text-muted-foreground">
            Эта ветка комментариев удалена или не существует.
          </p>
        ) : (
          <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
            <MessagesSquare className="size-8 opacity-60" aria-hidden />
            {readOnly ? "Комментариев нет." : "Комментариев пока нет — начните обсуждение первым."}
          </div>
        )}
      </div>
    </section>
  );
}
