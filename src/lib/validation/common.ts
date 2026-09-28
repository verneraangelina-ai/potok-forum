import { z } from "zod";

import { LIMITS } from "@/lib/constants";

const char = (code: number) => String.fromCharCode(code);
const range = (from: number, to: number) => `${char(from)}-${char(to)}`;

/** Символы нулевой ширины, управление направлением текста и BOM. */
const INVISIBLE_CHARS = new RegExp(
  `[${range(0x200b, 0x200f)}${range(0x202a, 0x202e)}${range(0x2060, 0x2064)}${char(0xfeff)}]`,
  "g",
);
/** Управляющие символы, кроме табуляции и переводов строк. */
const CONTROL_CHARS = new RegExp(
  `[${range(0x00, 0x08)}${char(0x0b)}${char(0x0c)}${range(0x0e, 0x1f)}${char(0x7f)}]`,
  "g",
);

/** Удаляет невидимые и управляющие символы (кроме переводов строк и табуляции). */
export function cleanText(value: string): string {
  return value.replace(INVISIBLE_CHARS, "").replace(CONTROL_CHARS, "");
}

// prettier-ignore
const PHONETIC: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "i",
  к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f",
  х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

/** Кириллические буквы, визуально похожие на латинские. */
// prettier-ignore
const VISUAL: Record<string, string> = {
  а: "a", в: "b", е: "e", ё: "e", и: "u", к: "k", м: "m", н: "h", о: "o", р: "p", с: "c",
  т: "t", у: "y", х: "x", і: "i",
};

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "@": "a", $: "s" };

const RESERVED_STEMS = ["admin", "moder"];

function mapChars(value: string, table: Record<string, string>): string {
  return Array.from(value, (char) => table[char] ?? char).join("");
}

/**
 * Проверяет, похоже ли имя на служебное (admin, админ, модератор, модер и их вариации:
 * смешение алфавитов, цифры вместо букв, разделители между буквами).
 */
export function isReservedName(name: string): boolean {
  const base = mapChars(name.toLowerCase().replace(/[^\p{L}\p{N}@$]/gu, ""), LEET);
  const variants = [mapChars(base, PHONETIC), mapChars(base, VISUAL)];
  return variants.some((variant) => RESERVED_STEMS.some((stem) => variant.includes(stem)));
}

export const authorNameSchema = z
  .string()
  .transform(cleanText)
  .pipe(
    z
      .string()
      .trim()
      .max(LIMITS.authorName, `Имя — не длиннее ${LIMITS.authorName} символов`)
      .refine((value) => !isReservedName(value), "Это имя зарезервировано за администрацией"),
  )
  .optional();

/** Скрытое поле-ловушка: живой человек его не видит и не заполняет. */
export const honeypotSchema = z.string().optional();

export const idSchema = z.number().int().positive();

export const idListSchema = z
  .array(idSchema)
  .min(1, "Ничего не выбрано")
  .max(100, "Можно выбрать не больше 100 записей");

export const reasonSchema = z
  .string()
  .transform(cleanText)
  .pipe(
    z
      .string()
      .trim()
      .min(2, "Укажите причину")
      .max(LIMITS.reason, `Причина — не длиннее ${LIMITS.reason} символов`),
  );

export const boardSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(LIMITS.boardSlug.min, `Адрес — от ${LIMITS.boardSlug.min} символов`)
  .max(LIMITS.boardSlug.max, `Адрес — до ${LIMITS.boardSlug.max} символов`)
  .regex(
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
    "Только латиница, цифры и дефис (не в начале и не в конце)",
  );
