import "server-only";

import path from "node:path";

import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL не задан"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET должен быть не короче 32 символов"),
  IP_HASH_SALT: z.string().min(16, "IP_HASH_SALT должен быть не короче 16 символов"),
  UPLOAD_DIR: z.string().min(1).default("./uploads"),
  MAX_UPLOAD_MB: z.coerce.number().positive().max(50).default(5),
});

export type ServerEnv = z.infer<typeof envSchema> & { uploadDirAbsolute: string };

let cached: ServerEnv | undefined;

/** Переменные окружения сервера. Проверяются при первом обращении, а не при сборке. */
export function serverEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Некорректные переменные окружения — ${details}`);
  }
  cached = {
    ...parsed.data,
    // Каталог задаётся во время выполнения — не даём сборщику трассировать весь проект.
    uploadDirAbsolute: path.resolve(
      /* turbopackIgnore: true */ process.cwd(),
      parsed.data.UPLOAD_DIR,
    ),
  };
  return cached;
}

export function maxUploadBytes(): number {
  return Math.floor(serverEnv().MAX_UPLOAD_MB * 1024 * 1024);
}
