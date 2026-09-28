"use client";

import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { useUrlParams } from "@/hooks/use-url-params";
import { cn } from "@/lib/utils";

/** Поиск с задержкой: URL обновляется через 400 мс после последнего ввода. */
export function SearchFilter({
  param = "q",
  placeholder,
  className,
}: {
  param?: string;
  placeholder: string;
  className?: string;
}) {
  const { searchParams, setParams, isPending } = useUrlParams();
  const current = searchParams.get(param) ?? "";
  const [value, setValue] = useState(current);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function update(next: string) {
    setValue(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setParams({ [param]: next.trim() || null }), 400);
  }

  return (
    <div className={cn("relative w-full sm:w-72", className)}>
      <Search
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="search"
        value={value}
        onChange={(event) => update(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="bg-background/50 pr-8 pl-8"
      />
      {isPending ? (
        <Spinner className="absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      ) : value ? (
        <button
          type="button"
          onClick={() => update("")}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          aria-label="Очистить поиск"
        >
          <X className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

export function SelectFilter({
  param,
  label,
  options,
  allLabel = "Все",
  className,
}: {
  param: string;
  label: string;
  options: Array<{ value: string; label: string }>;
  allLabel?: string;
  className?: string;
}) {
  const { searchParams, setParams } = useUrlParams();
  const current = searchParams.get(param) ?? "__all";
  return (
    <Select
      value={current}
      onValueChange={(value) => setParams({ [param]: value === "__all" ? null : value })}
    >
      <SelectTrigger
        className={cn("w-full bg-background/50 sm:w-52", className)}
        aria-label={label}
      >
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="__all">{allLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Сегментированный переключатель (статус «активные / удалённые / все» и т. п.). */
export function SegmentFilter<T extends string>({
  param,
  options,
  defaultValue,
  label,
}: {
  param: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  defaultValue: T;
  label: string;
}) {
  const { searchParams, setParams } = useUrlParams();
  const current = searchParams.get(param) ?? defaultValue;
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex rounded-lg border border-border bg-background/50 p-0.5"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={current === option.value}
          onClick={() =>
            setParams({ [param]: option.value === defaultValue ? null : option.value })
          }
          className={cn(
            "rounded-md px-3 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground",
            current === option.value && "bg-accent text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function TablePagination({
  page,
  pageSize,
  total,
}: {
  page: number;
  pageSize: number;
  total: number;
}) {
  const { setParams, isPending } = useUrlParams();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <nav
      aria-label="Страницы"
      className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground"
    >
      <span className="tabular-nums">
        {from.toLocaleString("ru-RU")}–{to.toLocaleString("ru-RU")} из{" "}
        {total.toLocaleString("ru-RU")}
      </span>
      <div className="flex items-center gap-1">
        {isPending ? <Spinner className="mr-1 size-4" /> : null}
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => setParams({ page: page - 1 > 1 ? page - 1 : null }, { keepPage: true })}
        >
          <ChevronLeft />
          Назад
        </Button>
        <span className="px-2 tabular-nums">
          {page} / {pages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= pages}
          onClick={() => setParams({ page: page + 1 }, { keepPage: true })}
        >
          Вперёд
          <ChevronRight />
        </Button>
      </div>
    </nav>
  );
}

export function FilterBar({ children }: { children: React.ReactNode }) {
  return <div className="mb-3 flex flex-wrap items-center gap-2">{children}</div>;
}
