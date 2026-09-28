# syntax=docker/dockerfile:1

# Образ форума «Поток». Цели сборки:
#   runner   — рабочее приложение (Next.js standalone), запускается от непривилегированного пользователя;
#   migrator — одноразовый контейнер: применяет миграции и заполняет пустую базу демо-данными.

FROM node:24-bookworm-slim AS base
WORKDIR /app
# openssl нужен Prisma CLI для миграций
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1

# ---------- Зависимости (вместе с dev: они нужны для сборки, миграций и seed) ----------
FROM base AS deps
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
# postinstall сразу генерирует Prisma Client в src/generated/prisma
RUN npm ci --no-audit --no-fund

# ---------- Сборка Next.js ----------
FROM deps AS builder
COPY . .
# Лимит тела Server Action вычисляется при сборке из MAX_UPLOAD_MB
ARG MAX_UPLOAD_MB=5
ENV MAX_UPLOAD_MB=${MAX_UPLOAD_MB} \
    NEXT_OUTPUT=standalone
RUN mkdir -p public && npm run build

# ---------- Миграции и seed ----------
FROM deps AS migrator
COPY . .
ENV PATH=/app/node_modules/.bin:$PATH \
    UPLOAD_DIR=/app/uploads
# seed идемпотентен: администратор создаётся, только если его нет, демо-данные — только в пустую базу.
# В конце каталог картинок отдаётся пользователю node, от которого работает приложение.
CMD ["sh", "-c", "mkdir -p \"$UPLOAD_DIR\" && prisma migrate deploy && prisma db seed && chown -R node:node \"$UPLOAD_DIR\""]

# ---------- Рабочий образ ----------
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    UPLOAD_DIR=/app/uploads
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
RUN mkdir -p /app/uploads && chown node:node /app/uploads
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/boards').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]
CMD ["node", "server.js"]
