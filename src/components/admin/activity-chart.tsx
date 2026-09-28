"use client";

import { format, parseISO } from "date-fns";
import { ru } from "date-fns/locale";
import { BarChart3, Table2 } from "lucide-react";
import { useState } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { ActivityPoint } from "@/server/queries/admin/dashboard";

const chartConfig = {
  posts: { label: "Посты", color: "var(--chart-1)" },
  comments: { label: "Комментарии", color: "var(--chart-2)" },
} satisfies ChartConfig;

const shortDate = (day: string) => format(parseISO(day), "d MMM", { locale: ru });
const longDate = (day: string) => format(parseISO(day), "d MMMM, EEEE", { locale: ru });

/** График активности за 30 дней с переключением на табличное представление. */
export function ActivityChart({ data }: { data: ActivityPoint[] }) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const totals = data.reduce(
    (acc, point) => ({ posts: acc.posts + point.posts, comments: acc.comments + point.comments }),
    { posts: 0, comments: 0 },
  );

  return (
    <section className="rounded-2xl surface p-4 sm:p-5" aria-labelledby="activity-title">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="activity-title" className="font-medium">
            Активность за 30 дней
          </h2>
          <p className="text-sm text-muted-foreground">
            {totals.posts.toLocaleString("ru-RU")} постов и{" "}
            {totals.comments.toLocaleString("ru-RU")} комментариев
          </p>
        </div>
        <div
          className="inline-flex rounded-lg border border-border p-0.5"
          role="group"
          aria-label="Вид"
        >
          {(
            [
              { value: "chart", label: "График", icon: BarChart3 },
              { value: "table", label: "Таблица", icon: Table2 },
            ] as const
          ).map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={view === value}
              onClick={() => setView(value)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground",
                view === value && "bg-accent text-foreground",
              )}
            >
              <Icon className="size-3.5" aria-hidden />
              {label}
            </button>
          ))}
        </div>
      </div>

      {view === "chart" ? (
        <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
          <AreaChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={24}
              tickFormatter={shortDate}
            />
            <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={32} />
            <ChartTooltip
              cursor
              content={
                <ChartTooltipContent
                  indicator="line"
                  labelFormatter={(value) => (typeof value === "string" ? longDate(value) : "")}
                />
              }
            />
            <ChartLegend content={<ChartLegendContent />} />
            {(["posts", "comments"] as const).map((key) => (
              <Area
                key={key}
                dataKey={key}
                type="monotone"
                stroke={`var(--color-${key})`}
                strokeWidth={2}
                fill={`var(--color-${key})`}
                fillOpacity={0.1}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--background)" }}
              />
            ))}
          </AreaChart>
        </ChartContainer>
      ) : (
        <div className="max-h-64 overflow-y-auto rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>День</TableHead>
                <TableHead className="text-right">Посты</TableHead>
                <TableHead className="text-right">Комментарии</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...data].reverse().map((point) => (
                <TableRow key={point.day}>
                  <TableCell>{longDate(point.day)}</TableCell>
                  <TableCell className="text-right tabular-nums">{point.posts}</TableCell>
                  <TableCell className="text-right tabular-nums">{point.comments}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}
