"use client";

import { Minus, Plus, Reply } from "lucide-react";
import { useState, type ReactNode } from "react";

import { CommentForm } from "@/components/comments/comment-form";
import { RelativeTime } from "@/components/date-time";
import { ReportButton } from "@/components/report-dialog";
import { Button } from "@/components/ui/button";
import { formatCount, REPLY_FORMS } from "@/lib/format";
import { cn } from "@/lib/utils";

type CommentShellProps = {
  id: number;
  postId: number;
  isDeleted: boolean;
  authorName: string | null;
  createdAt: string;
  descendantCount: number;
  canReply: boolean;
  /** Ответ на этот комментарий окажется глубже видимого уровня — после отправки открыть ветку. */
  threadUrlAfterReply?: string;
  body: ReactNode;
  moderation?: ReactNode;
  children?: ReactNode;
};

/**
 * Интерактивная оболочка комментария: сворачивание ветки и форма ответа.
 * Содержимое (Markdown) и вложенные ответы рендерятся на сервере и приходят через props.
 */
export function CommentShell({
  id,
  postId,
  isDeleted,
  authorName,
  createdAt,
  descendantCount,
  canReply,
  threadUrlAfterReply,
  body,
  moderation,
  children,
}: CommentShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [replying, setReplying] = useState(false);
  const toggle = () => setCollapsed((value) => !value);

  return (
    <div
      id={`comment-${id}`}
      className="-m-1.5 scroll-mt-24 rounded-lg p-1.5 transition-colors target:bg-accent/30"
    >
      <div className="flex gap-2">
        <div className="flex w-6 shrink-0 flex-col items-center">
          <button
            type="button"
            onClick={toggle}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Развернуть ветку" : "Свернуть ветку"}
            className="flex size-6 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            {collapsed ? <Plus className="size-3.5" /> : <Minus className="size-3.5" />}
          </button>
          {!collapsed ? (
            <button
              type="button"
              onClick={toggle}
              tabIndex={-1}
              aria-hidden
              className="group mt-1 flex w-full flex-1 justify-center"
            >
              <span className="w-px bg-border transition-colors group-hover:bg-foreground/40" />
            </button>
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex min-h-6 flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
            <span
              className={cn("font-medium text-foreground", isDeleted && "text-muted-foreground")}
            >
              {isDeleted ? "удалено" : authorName}
            </span>
            <span aria-hidden>·</span>
            <RelativeTime date={createdAt} />
            <a
              href={`#comment-${id}`}
              className="hover:text-foreground"
              aria-label="Ссылка на комментарий"
            >
              #{id}
            </a>
            {collapsed && descendantCount > 0 ? (
              <span>· {formatCount(descendantCount, REPLY_FORMS)} скрыто</span>
            ) : null}
          </div>

          {!collapsed ? (
            <>
              <div className="mt-1">{body}</div>
              {!isDeleted ? (
                <div className="mt-1 -ml-2 flex flex-wrap items-center gap-0.5">
                  {canReply ? (
                    <Button
                      variant="ghost"
                      size="xs"
                      className="text-muted-foreground"
                      onClick={() => setReplying((value) => !value)}
                      aria-expanded={replying}
                    >
                      <Reply />
                      Ответить
                    </Button>
                  ) : null}
                  <ReportButton targetType="COMMENT" targetId={id} className="h-6 px-2 text-xs" />
                  {moderation}
                </div>
              ) : null}
              {replying ? (
                <div className="mt-2">
                  <CommentForm
                    postId={postId}
                    parentId={id}
                    autoFocus
                    threadUrlAfterReply={threadUrlAfterReply}
                    onDone={() => setReplying(false)}
                    onCancel={() => setReplying(false)}
                  />
                </div>
              ) : null}
              {children ? <div className="mt-3 flex flex-col gap-4">{children}</div> : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
