"use client";

import {
  ArchiveRestore,
  Ban,
  Lock,
  LockOpen,
  Pin,
  PinOff,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { BanDialog, DeleteDialog } from "@/components/moderation/moderation-dialogs";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useActionRunner } from "@/hooks/use-action-runner";
import {
  banAuthorAction,
  deleteCommentsAction,
  deletePostsAction,
  lockPostsAction,
  pinPostsAction,
  restorePostsAction,
} from "@/server/actions/admin/content";

function QuickButton({
  icon: Icon,
  label,
  onClick,
  disabled,
  destructive,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  destructive?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          onClick={onClick}
          disabled={disabled}
          className={
            destructive ? "text-destructive hover:text-destructive" : "text-muted-foreground"
          }
        >
          <Icon />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Рамка, по которой сотрудник отличает свои кнопки от публичных. */
function ModerationGroup({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center gap-0.5 rounded-lg border border-dashed border-border px-0.5"
    >
      {children}
    </div>
  );
}

export function PostQuickModeration({
  postId,
  isPinned,
  isLocked,
}: {
  postId: number;
  isPinned: boolean;
  isLocked: boolean;
}) {
  const [dialog, setDialog] = useState<"delete" | "ban" | null>(null);
  const { run, pending } = useActionRunner();

  return (
    <>
      <ModerationGroup label="Модерация поста">
        <QuickButton
          icon={isPinned ? PinOff : Pin}
          label={isPinned ? "Открепить" : "Закрепить"}
          disabled={pending}
          onClick={() => run(() => pinPostsAction({ ids: [postId], value: !isPinned }))}
        />
        <QuickButton
          icon={isLocked ? LockOpen : Lock}
          label={isLocked ? "Открыть комментарии" : "Закрыть комментарии"}
          disabled={pending}
          onClick={() => run(() => lockPostsAction({ ids: [postId], value: !isLocked }))}
        />
        <QuickButton
          icon={Trash2}
          label="Удалить пост"
          destructive
          onClick={() => setDialog("delete")}
        />
        <QuickButton
          icon={Ban}
          label="Забанить автора"
          destructive
          onClick={() => setDialog("ban")}
        />
      </ModerationGroup>
      <DeleteDialog
        open={dialog === "delete"}
        onOpenChange={(open) => !open && setDialog(null)}
        title="Удалить пост"
        onConfirm={(reason) => run(() => deletePostsAction({ ids: [postId], reason }))}
      />
      <BanDialog
        open={dialog === "ban"}
        onOpenChange={(open) => !open && setDialog(null)}
        title="Забанить автора поста"
        onConfirm={(result) =>
          run(() => banAuthorAction({ targetType: "POST", targetId: postId, ...result }))
        }
      />
    </>
  );
}

export function CommentQuickModeration({ commentId }: { commentId: number }) {
  const [dialog, setDialog] = useState<"delete" | "ban" | null>(null);
  const { run } = useActionRunner();

  return (
    <>
      <ModerationGroup label="Модерация комментария">
        <QuickButton
          icon={Trash2}
          label="Удалить комментарий"
          destructive
          onClick={() => setDialog("delete")}
        />
        <QuickButton
          icon={Ban}
          label="Забанить автора"
          destructive
          onClick={() => setDialog("ban")}
        />
      </ModerationGroup>
      <DeleteDialog
        open={dialog === "delete"}
        onOpenChange={(open) => !open && setDialog(null)}
        title="Удалить комментарий"
        description="Если у комментария есть ответы, в дереве останется пометка «[удалено модератором]»."
        onConfirm={(reason) => run(() => deleteCommentsAction({ ids: [commentId], reason }))}
      />
      <BanDialog
        open={dialog === "ban"}
        onOpenChange={(open) => !open && setDialog(null)}
        title="Забанить автора комментария"
        onConfirm={(result) =>
          run(() => banAuthorAction({ targetType: "COMMENT", targetId: commentId, ...result }))
        }
      />
    </>
  );
}

/** Для заглушки удалённого поста: сотрудник может сразу вернуть пост. */
export function RestorePostButton({ postId }: { postId: number }) {
  const { run, pending } = useActionRunner();
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() => run(() => restorePostsAction({ ids: [postId] }))}
    >
      <ArchiveRestore />
      Восстановить пост
    </Button>
  );
}
