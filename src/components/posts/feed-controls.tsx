import { Clock, Flame, Trophy } from "lucide-react";
import Link from "next/link";

import {
  FEED_SORT_LABELS,
  FEED_SORTS,
  TOP_PERIOD_LABELS,
  TOP_PERIODS,
  type FeedSort,
  type TopPeriod,
} from "@/lib/constants";
import { cn } from "@/lib/utils";

const SORT_ICONS = { hot: Flame, new: Clock, top: Trophy } as const;

function hrefFor(basePath: string, sort: FeedSort, period?: TopPeriod) {
  const params = new URLSearchParams();
  if (sort !== "hot") params.set("sort", sort);
  if (sort === "top" && period && period !== "day") params.set("t", period);
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

type FeedControlsProps = {
  basePath: string;
  sort: FeedSort;
  period: TopPeriod;
};

/** Переключатели сортировки ленты — обычные ссылки, состояние живёт в URL. */
export function FeedControls({ basePath, sort, period }: FeedControlsProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <nav aria-label="Сортировка" className="inline-flex rounded-xl surface p-1 text-sm">
        {FEED_SORTS.map((value) => {
          const Icon = SORT_ICONS[value];
          const active = value === sort;
          return (
            <Link
              key={value}
              href={hrefFor(basePath, value, period)}
              aria-current={active ? "page" : undefined}
              scroll={false}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-muted-foreground transition-colors hover:text-foreground",
                active && "bg-accent text-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {FEED_SORT_LABELS[value]}
            </Link>
          );
        })}
      </nav>

      {sort === "top" ? (
        <nav aria-label="Период" className="inline-flex gap-1 text-xs">
          {TOP_PERIODS.map((value) => {
            const active = value === period;
            return (
              <Link
                key={value}
                href={hrefFor(basePath, "top", value)}
                aria-current={active ? "page" : undefined}
                scroll={false}
                className={cn(
                  "rounded-full border border-border px-3 py-1 text-muted-foreground transition-colors hover:text-foreground",
                  active && "border-foreground/40 bg-accent text-foreground",
                )}
              >
                {TOP_PERIOD_LABELS[value]}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}
