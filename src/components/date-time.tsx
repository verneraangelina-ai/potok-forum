"use client";

import { useEffect, useReducer } from "react";

import { formatDateTime, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";

/** «5 минут назад» с полной датой во всплывающей подсказке; обновляется раз в минуту. */
export function RelativeTime({ date, className }: { date: string; className?: string }) {
  const [, tick] = useReducer((value: number) => value + 1, 0);
  useEffect(() => {
    const timer = window.setInterval(tick, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <time
      dateTime={date}
      title={formatDateTime(date)}
      className={cn("whitespace-nowrap", className)}
      suppressHydrationWarning
    >
      {formatRelative(date)}
    </time>
  );
}

/** Абсолютная дата в часовом поясе браузера. */
export function DateTime({ date, className }: { date: string; className?: string }) {
  return (
    <time dateTime={date} className={cn("whitespace-nowrap", className)} suppressHydrationWarning>
      {formatDateTime(date)}
    </time>
  );
}
