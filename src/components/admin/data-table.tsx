"use client";

import {
  createColumnHelper,
  metaHelper,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type RowData,
  type RowSelectionState,
  type SortingState,
  type TableOptions,
  type Updater,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Inbox, X } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useUrlParams } from "@/hooks/use-url-params";
import { cn } from "@/lib/utils";

type ColumnMeta = { className?: string; headerClassName?: string };

/** Набор возможностей таблиц админки: серверная сортировка и выбор строк. */
export const dataTableFeatures = tableFeatures({
  rowSortingFeature,
  rowSelectionFeature,
  columnMeta: metaHelper<ColumnMeta>(),
});
export type DataTableFeatures = typeof dataTableFeatures;
export type DataTableColumns<TData extends RowData> = TableOptions<
  DataTableFeatures,
  TData
>["columns"];

export function createAdminColumnHelper<TData extends RowData>() {
  return createColumnHelper<DataTableFeatures, TData>();
}

type DataTableProps<TData extends { id: number }> = {
  columns: DataTableColumns<TData>;
  data: TData[];
  /** Текущая сортировка из URL (сортирует сервер). */
  sort?: { id: string; desc: boolean } | null;
  selectable?: boolean;
  /** Панель массовых действий над выбранными строками. */
  bulkActions?: (selected: TData[], clearSelection: () => void) => ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  rowClassName?: (row: TData) => string | undefined;
  caption: string;
};

const EMPTY_SORT: SortingState = [];

export function DataTable<TData extends { id: number }>({
  columns,
  data,
  sort,
  selectable = false,
  bulkActions,
  emptyTitle = "Ничего не найдено",
  emptyDescription = "Попробуйте изменить фильтры.",
  rowClassName,
  caption,
}: DataTableProps<TData>) {
  const { setParams } = useUrlParams();
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const sorting = useMemo<SortingState>(
    () => (sort ? [{ id: sort.id, desc: sort.desc }] : EMPTY_SORT),
    [sort],
  );

  const allColumns = useMemo<DataTableColumns<TData>>(() => {
    if (!selectable) return columns;
    const helper = createColumnHelper<DataTableFeatures, TData>();
    const selectColumn = helper.display({
      id: "select",
      meta: { className: "w-10", headerClassName: "w-10" },
      header: ({ table }) => (
        <Checkbox
          aria-label="Выбрать все на странице"
          checked={
            table.getIsAllPageRowsSelected()
              ? true
              : table.getIsSomePageRowsSelected()
                ? "indeterminate"
                : false
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(value === true)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label={`Выбрать строку ${row.id}`}
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(value === true)}
        />
      ),
    });
    return [selectColumn, ...columns];
  }, [columns, selectable]);

  const table = useTable({
    features: dataTableFeatures,
    columns: allColumns,
    data,
    getRowId: (row) => String(row.id),
    state: { sorting, rowSelection },
    onRowSelectionChange: setRowSelection,
    onSortingChange: (updater: Updater<SortingState>) => {
      const next = typeof updater === "function" ? updater(sorting) : updater;
      const first = next[0];
      setParams({ sort: first?.id ?? null, dir: first ? (first.desc ? "desc" : "asc") : null });
    },
    manualSorting: true,
    enableSortingRemoval: false,
    sortDescFirst: true,
    enableMultiSort: false,
    defaultColumn: { enableSorting: false },
  });

  const selectedIds = new Set(Object.keys(rowSelection));
  const selected = data.filter((row) => selectedIds.has(String(row.id)));
  const clearSelection = () => setRowSelection({});

  if (data.length === 0) {
    return <EmptyState icon={Inbox} title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="flex flex-col gap-2">
      {selectable && selected.length > 0 && bulkActions ? (
        <div className="sticky top-16 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-popover/95 p-2 shadow-lg backdrop-blur-xl">
          <span className="px-2 text-sm">
            Выбрано: <span className="font-medium tabular-nums">{selected.length}</span>
          </span>
          {bulkActions(selected, clearSelection)}
          <Button variant="ghost" size="sm" onClick={clearSelection} className="ml-auto">
            <X />
            Снять выбор
          </Button>
        </div>
      ) : null}
      <div className="overflow-hidden rounded-xl surface">
        <Table>
          <caption className="sr-only">{caption}</caption>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map((header) => {
                  const meta = header.column.columnDef.meta;
                  const sorted = header.column.getIsSorted();
                  return (
                    <TableHead
                      key={header.id}
                      className={cn("text-xs text-muted-foreground", meta?.headerClassName)}
                      aria-sort={
                        sorted === "asc"
                          ? "ascending"
                          : sorted === "desc"
                            ? "descending"
                            : undefined
                      }
                    >
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="-ml-1 inline-flex items-center gap-1 rounded px-1 py-0.5 hover:text-foreground"
                        >
                          <table.FlexRender header={header} />
                          {sorted === "asc" ? (
                            <ArrowUp className="size-3.5" aria-hidden />
                          ) : sorted === "desc" ? (
                            <ArrowDown className="size-3.5" aria-hidden />
                          ) : (
                            <ArrowUpDown className="size-3.5 opacity-40" aria-hidden />
                          )}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() ? "selected" : undefined}
                className={rowClassName?.(row.original)}
              >
                {row.getAllCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn("align-top", cell.column.columnDef.meta?.className)}
                  >
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
