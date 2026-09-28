import { CornerDownRight } from "lucide-react";
import Link from "next/link";

import { CommentShell } from "@/components/comments/comment-shell";
import { Markdown } from "@/components/markdown";
import { CommentQuickModeration } from "@/components/moderation/quick-moderation";
import { COMMENT_MAX_DEPTH } from "@/lib/constants";
import { formatCount, REPLY_FORMS } from "@/lib/format";
import type { CommentNodeData } from "@/lib/types";

export type CommentTreeContext = {
  postId: number;
  postUrl: string;
  canReply: boolean;
  canModerate: boolean;
};

/** Дерево комментариев: серверный рендер, интерактивность — в CommentShell. */
export function CommentTree({
  nodes,
  context,
}: {
  nodes: CommentNodeData[];
  context: CommentTreeContext;
}) {
  return (
    <div className="flex flex-col gap-5">
      {nodes.map((node) => (
        <CommentNode key={node.id} node={node} context={context} />
      ))}
    </div>
  );
}

function CommentNode({ node, context }: { node: CommentNodeData; context: CommentTreeContext }) {
  const threadUrl = `${context.postUrl}?thread=${node.id}`;
  return (
    <CommentShell
      id={node.id}
      postId={context.postId}
      isDeleted={node.isDeleted}
      authorName={node.authorName}
      createdAt={node.createdAt}
      descendantCount={node.descendantCount}
      canReply={context.canReply}
      moderation={
        context.canModerate && !node.isDeleted ? (
          <CommentQuickModeration commentId={node.id} />
        ) : undefined
      }
      threadUrlAfterReply={node.depth >= COMMENT_MAX_DEPTH - 1 ? threadUrl : undefined}
      body={
        node.isDeleted ? (
          <p className="text-sm text-muted-foreground italic">[удалено модератором]</p>
        ) : (
          <Markdown>{node.body ?? ""}</Markdown>
        )
      }
    >
      {node.children.length > 0
        ? node.children.map((child) => (
            <CommentNode key={child.id} node={child} context={context} />
          ))
        : null}
      {node.isTruncated ? (
        <Link
          href={`${threadUrl}#comments`}
          className="inline-flex w-fit items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <CornerDownRight className="size-3.5" aria-hidden />
          Продолжить ветку · {formatCount(node.descendantCount, REPLY_FORMS)}
        </Link>
      ) : null}
    </CommentShell>
  );
}
