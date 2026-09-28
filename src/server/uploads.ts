import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";

import { LIMITS } from "@/lib/constants";
import { maxUploadBytes, serverEnv } from "@/server/env";

const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "gif"]);
const MAX_INPUT_PIXELS = 50_000_000;

export const UPLOAD_FILE_RE = /^[0-9a-f-]{36}[.]webp$/;

export class ImageUploadError extends Error {}

export type InspectedImage = { buffer: Buffer; animated: boolean };

/**
 * Быстрая проверка до лимитов и тяжёлой обработки: размер файла и реальный формат
 * по содержимому (sharp читает заголовок, расширению и MIME-типу не верим).
 */
export async function inspectImage(file: File): Promise<InspectedImage> {
  if (file.size === 0) throw new ImageUploadError("Файл пустой.");
  if (file.size > maxUploadBytes()) {
    throw new ImageUploadError(`Картинка больше ${serverEnv().MAX_UPLOAD_MB} МБ.`);
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  let format: string | undefined;
  let pages = 1;
  try {
    const meta = await sharp(buffer, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
    format = meta.format;
    pages = meta.pages ?? 1;
  } catch {
    throw new ImageUploadError("Файл не похож на картинку.");
  }
  if (!format || !ALLOWED_FORMATS.has(format)) {
    throw new ImageUploadError("Поддерживаются только JPEG, PNG, WebP и GIF.");
  }
  return { buffer, animated: pages > 1 };
}

/**
 * Пережимает в WebP (не больше 2000px по большей стороне), удаляет метаданные
 * и сохраняет в UPLOAD_DIR под случайным именем. Возвращает публичный URL.
 */
export async function storeImage({ buffer, animated }: InspectedImage): Promise<string> {
  let pipeline = sharp(buffer, { animated, limitInputPixels: MAX_INPUT_PIXELS });
  // Поворот по EXIF до удаления метаданных (у анимаций EXIF-ориентации не бывает).
  if (!animated) pipeline = pipeline.rotate();

  let output: Buffer;
  try {
    output = await pipeline
      .resize({
        width: LIMITS.imageMaxSide,
        height: LIMITS.imageMaxSide,
        fit: "inside",
        withoutEnlargement: true,
      })
      // Без keepMetadata()/withMetadata() sharp не переносит EXIF, ICC и XMP в результат.
      .webp({ quality: 82, effort: 4 })
      .toBuffer();
  } catch {
    throw new ImageUploadError("Не удалось обработать картинку.");
  }

  const dir = serverEnv().uploadDirAbsolute;
  await mkdir(dir, { recursive: true });
  const fileName = `${randomUUID()}.webp`;
  await writeFile(path.join(dir, fileName), output);
  return `/uploads/${fileName}`;
}
