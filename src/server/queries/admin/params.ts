import "server-only";

import { z } from "zod";

import { ADMIN_PAGE_SIZE } from "@/lib/constants";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Номер страницы, сортировка и направление из URL. Некорректное — значения по умолчанию. */
export function parseTableParams<TSort extends string>(
  params: SearchParams,
  sortable: readonly [TSort, ...TSort[]],
  defaultSort: TSort,
) {
  const page = z.coerce.number().int().min(1).max(100_000).catch(1).parse(first(params.page));
  const sort = z.enum(sortable).catch(defaultSort).parse(first(params.sort));
  const dir = z.enum(["asc", "desc"]).catch("desc").parse(first(params.dir));
  return { page, pageSize: ADMIN_PAGE_SIZE, sort, dir, skip: (page - 1) * ADMIN_PAGE_SIZE };
}

export function paramString(params: SearchParams, key: string, max = 200): string | undefined {
  const value = first(params[key])?.trim();
  return value ? value.slice(0, max) : undefined;
}

export function paramInt(params: SearchParams, key: string): number | undefined {
  const parsed = z.coerce.number().int().positive().safeParse(first(params[key]));
  return parsed.success ? parsed.data : undefined;
}

export function paramEnum<T extends string>(
  params: SearchParams,
  key: string,
  values: readonly [T, ...T[]],
  fallback: T,
): T {
  return z.enum(values).catch(fallback).parse(first(params[key]));
}

export type { SearchParams };
