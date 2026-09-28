import { readFile } from "node:fs/promises";
import path from "node:path";

import { serverEnv } from "@/server/env";
import { UPLOAD_FILE_RE } from "@/server/uploads";

/**
 * Отдаёт загруженные картинки из UPLOAD_DIR. Имя файла проверяется строгим шаблоном
 * (UUID + .webp), поэтому выйти за пределы каталога нельзя.
 */
export async function GET(_request: Request, context: RouteContext<"/uploads/[file]">) {
  const { file } = await context.params;
  if (!UPLOAD_FILE_RE.test(file)) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const data = await readFile(path.join(serverEnv().uploadDirAbsolute, file));
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(data.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
