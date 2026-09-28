"use client";

import { ArrowBigDown, ArrowBigUp } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { NETWORK_ERROR, toastActionError } from "@/lib/client-feedback";
import type { VoteValue } from "@/lib/types";
import { cn } from "@/lib/utils";
import { votePost } from "@/server/actions/votes";

type VoteControlProps = {
  postId: number;
  initialScore: number;
  initialVote: VoteValue;
  className?: string;
};

/**
 * Голосование с оптимистичным обновлением. Повторный клик снимает голос,
 * клик по противоположной стрелке меняет его. На сервер уходит итоговое значение,
 * поэтому быстрые клики не рассинхронизируют счёт.
 */
export function VoteControl({ postId, initialScore, initialVote, className }: VoteControlProps) {
  const [state, setState] = useState({ score: initialScore, vote: initialVote });
  const latestRequest = useRef(0);

  async function cast(direction: 1 | -1) {
    const previous = state;
    const nextVote: VoteValue = state.vote === direction ? 0 : direction;
    setState({ vote: nextVote, score: state.score - state.vote + nextVote });

    const requestId = ++latestRequest.current;
    try {
      const result = await votePost({ postId, value: nextVote });
      if (requestId !== latestRequest.current) return;
      if (!result.ok) {
        setState(previous);
        toastActionError(result);
        return;
      }
      setState({ score: result.data.score, vote: result.data.vote });
    } catch {
      if (requestId !== latestRequest.current) return;
      setState(previous);
      toast.error(NETWORK_ERROR);
    }
  }

  const { score, vote } = state;

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border border-border bg-background/40",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => cast(1)}
        aria-pressed={vote === 1}
        aria-label={vote === 1 ? "Снять голос «за»" : "Голосовать «за»"}
        className={cn(
          "flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-upvote/15 hover:text-upvote focus-visible:ring-2 focus-visible:ring-ring/50",
          vote === 1 && "text-upvote",
        )}
      >
        <ArrowBigUp className={cn("size-5", vote === 1 && "fill-current")} />
      </button>
      <span
        aria-live="polite"
        aria-label={`Рейтинг ${score}`}
        className={cn(
          "min-w-7 text-center text-sm font-medium tabular-nums",
          vote === 1 && "text-upvote",
          vote === -1 && "text-downvote",
        )}
      >
        {score}
      </span>
      <button
        type="button"
        onClick={() => cast(-1)}
        aria-pressed={vote === -1}
        aria-label={vote === -1 ? "Снять голос «против»" : "Голосовать «против»"}
        className={cn(
          "flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-downvote/15 hover:text-downvote focus-visible:ring-2 focus-visible:ring-ring/50",
          vote === -1 && "text-downvote",
        )}
      >
        <ArrowBigDown className={cn("size-5", vote === -1 && "fill-current")} />
      </button>
    </div>
  );
}
