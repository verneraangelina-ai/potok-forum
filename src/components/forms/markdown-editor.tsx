"use client";

import { Eye, PencilLine } from "lucide-react";
import { useState, type ComponentProps } from "react";

import { Markdown } from "@/components/markdown";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type MarkdownEditorProps = Omit<ComponentProps<typeof Textarea>, "value" | "onChange"> & {
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  invalid?: boolean;
};

/** Поле ввода Markdown с вкладкой превью и счётчиком символов. */
export function MarkdownEditor({
  value,
  onChange,
  maxLength,
  invalid,
  className,
  rows = 6,
  ...props
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<"write" | "preview">("write");
  const length = value.length;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-input bg-background/40 transition-colors focus-within:border-ring",
        invalid && "border-destructive",
      )}
    >
      <div className="flex items-center gap-1 border-b border-border px-1.5 py-1" role="tablist">
        <TabButton active={mode === "write"} onClick={() => setMode("write")} icon={PencilLine}>
          Текст
        </TabButton>
        <TabButton active={mode === "preview"} onClick={() => setMode("preview")} icon={Eye}>
          Превью
        </TabButton>
        <span
          className={cn(
            "ml-auto px-1.5 text-xs text-muted-foreground tabular-nums",
            length > maxLength && "text-destructive",
          )}
        >
          {length.toLocaleString("ru-RU")} / {maxLength.toLocaleString("ru-RU")}
        </span>
      </div>
      {mode === "write" ? (
        <Textarea
          {...props}
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={invalid}
          className={cn(
            "min-h-28 resize-y rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0 dark:bg-transparent",
            className,
          )}
        />
      ) : (
        <div className="max-h-[28rem] min-h-28 overflow-y-auto px-3 py-2">
          {value.trim() ? (
            <Markdown>{value}</Markdown>
          ) : (
            <p className="text-sm text-muted-foreground">Нечего показывать — текст пустой.</p>
          )}
        </div>
      )}
      <p className="border-t border-border px-3 py-1.5 text-[0.7rem] text-muted-foreground">
        Markdown: **жирный**, *курсив*, [ссылка](https://…), списки, &gt; цитаты, `код`. HTML не
        поддерживается.
      </p>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof Eye;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground",
        active && "bg-accent text-foreground",
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {children}
    </button>
  );
}
