/**
 * Seed форума «Поток»: первый администратор из переменных окружения и демо-контент.
 * Повторный запуск безопасен: администратор создаётся только если его нет,
 * демо-данные — только в пустую базу.
 */
import "dotenv/config";

import { createHash, randomUUID } from "node:crypto";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { fakerRU as faker } from "@faker-js/faker";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import sharp from "sharp";

import { PrismaClient } from "../src/generated/prisma/client";
import type { ReportReason } from "../src/generated/prisma/enums";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const IP_HASH_SALT = process.env.IP_HASH_SALT ?? "";
const UPLOAD_DIR = path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? "./uploads");
const HOUR = 60 * 60 * 1000;
const now = Date.now();

faker.seed(20260927);

function hashIp(ip: string) {
  return createHash("sha256").update(`${ip}${IP_HASH_SALT}`).digest("hex");
}

function pick<T>(items: readonly T[]): T {
  return items[faker.number.int({ min: 0, max: items.length - 1 })];
}

function chance(probability: number) {
  return faker.number.float({ min: 0, max: 1 }) < probability;
}

/* ------------------------------------------------------------------ */
/* Администратор                                                       */
/* ------------------------------------------------------------------ */

async function seedAdmin() {
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password) {
    throw new Error("Задайте ADMIN_USERNAME и ADMIN_PASSWORD в .env");
  }
  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD должен быть не короче 8 символов");
  }
  const existing = await prisma.staffUser.findUnique({ where: { username } });
  if (existing) {
    console.log(`Администратор «${username}» уже существует — пароль не меняю.`);
    return existing;
  }
  const admin = await prisma.staffUser.create({
    data: { username, passwordHash: await bcrypt.hash(password, 12), role: "ADMIN" },
  });
  console.log(`Создан администратор «${username}».`);
  return admin;
}

/* ------------------------------------------------------------------ */
/* Демо-картинки: абстрактные «потоки» в духе фона сайта               */
/* ------------------------------------------------------------------ */

async function createDemoImage(index: number): Promise<string> {
  const width = 1200;
  const height = 800;
  const hue = (index * 67 + 200) % 360;
  const lines: string[] = [];
  const cx = width / 2;
  const cy = height / 2;
  for (let i = 0; i < 46; i++) {
    const left = i % 2 === 0;
    const startY = (i / 46) * height * 1.4 - height * 0.2;
    const x0 = left ? 0 : width;
    const x1 = left ? cx * 0.5 : width - cx * 0.5;
    const x2 = left ? cx * 0.8 : width - cx * 0.8;
    lines.push(
      `<path d="M${x0},${startY} C${x1},${startY} ${x2},${cy} ${cx},${cy}" stroke="white" stroke-opacity="0.35" stroke-width="1.4" stroke-dasharray="1 5" fill="none"/>`,
    );
  }
  const dots = Array.from({ length: 60 }, () => {
    const x = faker.number.int({ min: 0, max: width });
    const y = faker.number.int({ min: 0, max: height });
    return `<rect x="${x}" y="${y}" width="3" height="3" fill="white" fill-opacity="0.7"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
      <radialGradient id="g" cx="50%" cy="50%" r="75%">
        <stop offset="0%" stop-color="hsl(${hue}, 45%, 22%)"/>
        <stop offset="100%" stop-color="hsl(${(hue + 40) % 360}, 30%, 5%)"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    ${lines.join("")}
    ${dots}
    <circle cx="${cx}" cy="${cy}" r="${18 + index * 3}" fill="white" fill-opacity="0.08"/>
  </svg>`;
  const fileName = `${randomUUID()}.webp`;
  const buffer = await sharp(Buffer.from(svg)).webp({ quality: 80 }).toBuffer();
  await writeFile(path.join(UPLOAD_DIR, fileName), buffer);
  return `/uploads/${fileName}`;
}

/* ------------------------------------------------------------------ */
/* Контент                                                             */
/* ------------------------------------------------------------------ */

type SeedPost = { title: string; link?: string; image?: boolean };

const BOARDS: Array<{
  slug: string;
  title: string;
  description: string;
  rules: string;
  posts: SeedPost[];
}> = [
  {
    slug: "news",
    title: "Новости",
    description: "Главные события дня и их обсуждение. Указывайте источники.",
    rules:
      "1. Указывайте источник новости.\n2. Без оскорблений и травли.\n3. Кликбейтные заголовки удаляются.\n4. Политические срачи — в меру.",
    posts: [
      { title: "Правила ветки «Новости» — прочитайте перед публикацией" },
      { title: "В городе открыли новую линию метро: делимся впечатлениями" },
      { title: "Как вы проверяете новости перед тем, как ими делиться?" },
      { title: "Цены на продукты за год: сравниваем чеки" },
      {
        title: "Запуск нового спутника перенесли — что известно",
        link: "https://ru.wikipedia.org/wiki/Искусственный_спутник_Земли",
      },
      { title: "Кто следит за погодными аномалиями этой осенью?" },
      { title: "Реформа ЖКХ: что поменяется для жильцов" },
      {
        title: "Главные научные открытия месяца — собираем в одном месте",
        link: "https://ru.wikipedia.org/wiki/Наука",
      },
      { title: "Почему все обсуждают новые правила для самокатов" },
      { title: "Итоги недели: что вы запомнили?" },
    ],
  },
  {
    slug: "tech",
    title: "Технологии",
    description: "Железо, софт, программирование и всё, что с ними связано.",
    rules:
      "1. Вопросы по выбору железа — с бюджетом и задачами.\n2. Код оформляйте блоками ```.\n3. Реклама своих сервисов — только с пометкой.",
    posts: [
      { title: "Правила ветки и FAQ по выбору железа" },
      { title: "Перешёл с Windows на Linux — месяц спустя" },
      { title: "Какой язык учить первым в 2026 году?" },
      { title: "Собрал домашний сервер на мини-ПК: конфиг и грабли", image: true },
      { title: "Нейросети в работе: где реально помогают, а где мешают" },
      { title: "Механическая клавиатура за разумные деньги — посоветуйте" },
      { title: "Почему ноутбук греется даже в простое" },
      {
        title: "Self-hosted альтернативы облачным сервисам: ваш список",
        link: "https://ru.wikipedia.org/wiki/Самостоятельный_хостинг",
      },
      { title: "Rust или Go для бэкенда небольшого проекта?" },
      { title: "Показываю свой рабочий стол — критикуйте", image: true },
    ],
  },
  {
    slug: "games",
    title: "Игры",
    description: "Видеоигры, настолки и игровая индустрия. Спойлеры — под предупреждением.",
    rules:
      "1. Спойлеры помечайте в заголовке.\n2. Без пиратских ссылок.\n3. Поиск тиммейтов — приветствуется.",
    posts: [
      { title: "Правила ветки «Игры»: спойлеры только с предупреждением" },
      { title: "Во что играете на этой неделе?" },
      { title: "Инди-игры, которые незаслуженно прошли мимо" },
      { title: "Стоит ли брать портативную консоль в 2026?" },
      { title: "Настолки для компании из 4–6 человек" },
      {
        title: "Лучшие саундтреки в играх — делимся",
        link: "https://ru.wikipedia.org/wiki/Музыка_в_компьютерных_играх",
      },
      { title: "Прошёл ремейк классики: впечатления без спойлеров" },
      { title: "Ищу напарника для кооператива на двоих" },
      { title: "Почему сюжетные игры снова в моде" },
      { title: "Скриншот, который передаёт атмосферу", image: true },
    ],
  },
  {
    slug: "humor",
    title: "Юмор",
    description: "Смешное, мемы и истории из жизни. Улыбайтесь чаще.",
    rules: "1. Без травли конкретных людей.\n2. Без политики.\n3. Баяны — с пометкой [баян].",
    posts: [
      { title: "Правила ветки «Юмор»: без травли и политики" },
      { title: "Кот научился открывать холодильник", image: true },
      { title: "Самые нелепые автозамены в вашем телефоне" },
      { title: "Подслушано в маршрутке" },
      { title: "Когда сказал «я быстро» и ушёл на три часа" },
      { title: "Лучшие отмазки опоздавших на работу" },
      { title: "Мем дня: понедельник против кофе", image: true },
      { title: "Диалоги с техподдержкой, которые стоит увековечить" },
      { title: "Самый неловкий момент на собеседовании" },
      { title: "Анекдоты, которые понимают только программисты" },
    ],
  },
  {
    slug: "misc",
    title: "Разное",
    description: "Всё, что не подошло в другие ветки: хобби, быт, книги, кино.",
    rules:
      "1. Уважайте собеседников.\n2. Реклама запрещена.\n3. Остальное — по общим правилам форума.",
    posts: [
      { title: "О ветке «Разное» и общих правилах форума" },
      { title: "Какую книгу вы перечитывали больше всего?" },
      { title: "Посоветуйте хобби, которое не требует много денег" },
      { title: "Как вы боретесь с прокрастинацией?" },
      { title: "Фото с вечерней прогулки", image: true },
      { title: "Рецепт идеального борща — спорим в комментариях" },
      { title: "Переезд в другой город: чеклист от тех, кто прошёл" },
      { title: "Что посмотреть вечером: делимся фильмами" },
      { title: "Полезные привычки, которые реально прижились" },
      { title: "Вопрос к знатокам растений: почему желтеют листья" },
    ],
  },
];

const COMMENT_PHRASES = [
  "Полностью согласен.",
  "А есть источник?",
  "Интересно, спасибо, что поделились.",
  "У меня было точно так же.",
  "Плюсую, актуально.",
  "Можно подробнее?",
  "Хороший вопрос, тоже интересно.",
  "Не соглашусь, у меня опыт обратный.",
  "Сохранил, пригодится.",
  "Это уже обсуждали, но всё равно спасибо.",
  "Попробуй сначала обновиться, обычно помогает.",
  "Лучший комментарий в треде.",
  "Звучит слишком хорошо, чтобы быть правдой.",
  "Автор, продолжай!",
  "А как это решается на практике?",
];

function makePostBody(boardSlug: string, isRules: boolean, rules: string): string {
  if (isRules) {
    return `Добро пожаловать! Перед публикацией прочитайте правила:\n\n${rules}\n\n**Нарушения** удаляются модераторами, злостные нарушители получают бан. Пожаловаться на пост или комментарий можно кнопкой «Пожаловаться».`;
  }
  const parts = [faker.lorem.paragraph({ min: 2, max: 4 })];
  if (chance(0.5)) parts.push(faker.lorem.paragraph({ min: 1, max: 3 }));
  if (chance(0.35)) {
    parts.push(
      Array.from(
        { length: faker.number.int({ min: 2, max: 4 }) },
        () => `- ${faker.lorem.sentence()}`,
      ).join("\n"),
    );
  }
  if (boardSlug === "tech" && chance(0.5)) {
    parts.push("```bash\nsudo apt update && sudo apt upgrade\n```");
  }
  if (chance(0.25)) parts.push(`> ${faker.lorem.sentence()}`);
  if (chance(0.3)) parts.push(`**Итого:** ${faker.lorem.sentence().toLowerCase()}`);
  return parts.join("\n\n");
}

function makeCommentBody(): string {
  if (chance(0.45)) return pick(COMMENT_PHRASES);
  const text = faker.lorem.sentences({ min: 1, max: 3 });
  return chance(0.2) ? `${pick(COMMENT_PHRASES)} ${text}` : text;
}

async function seedDemoContent(adminId: number) {
  if ((await prisma.board.count()) > 0) {
    console.log("В базе уже есть ветки — демо-данные не добавляю.");
    return;
  }

  await mkdir(UPLOAD_DIR, { recursive: true });
  // База пустая — значит, на картинки из UPLOAD_DIR больше никто не ссылается (например, после db:reset).
  // Удаляются только файлы, которые создаёт само приложение: <uuid>.webp.
  for (const file of await readdir(UPLOAD_DIR)) {
    if (/^[0-9a-f-]{36}[.]webp$/.test(file)) await rm(path.join(UPLOAD_DIR, file));
  }

  // Пул «посетителей»: у каждого свой anonId и хеш IP.
  const visitors = Array.from({ length: 28 }, () => ({
    anonId: randomUUID(),
    ipHash: hashIp(faker.internet.ipv4()),
    name: chance(0.55) ? "Аноним" : faker.person.firstName(),
  }));

  let imageIndex = 0;
  const posts: Array<{ id: number; createdAt: Date; boardSlug: string }> = [];

  for (const [boardIndex, boardData] of BOARDS.entries()) {
    const board = await prisma.board.create({
      data: {
        slug: boardData.slug,
        title: boardData.title,
        description: boardData.description,
        rules: boardData.rules,
        sortOrder: boardIndex,
      },
    });

    for (const [postIndex, postData] of boardData.posts.entries()) {
      const isRules = postIndex === 0;
      const author = pick(visitors);
      const hoursAgo = isRules
        ? 24 * 20
        : Math.pow(faker.number.float({ min: 0, max: 1 }), 1.7) * 24 * 10;
      const createdAt = new Date(
        now - hoursAgo * HOUR - faker.number.int({ min: 0, max: 50 }) * 60_000,
      );
      const post = await prisma.post.create({
        data: {
          boardId: board.id,
          title: postData.title,
          body:
            postData.image && chance(0.5)
              ? ""
              : makePostBody(boardData.slug, isRules, boardData.rules),
          imageUrl: postData.image ? await createDemoImage(imageIndex++) : null,
          linkUrl: postData.link ?? null,
          authorName: isRules ? "Аноним" : author.name,
          anonId: author.anonId,
          ipHash: author.ipHash,
          isPinned: isRules,
          isLocked: isRules,
          createdAt,
          updatedAt: createdAt,
        },
      });
      posts.push({ id: post.id, createdAt, boardSlug: boardData.slug });
    }
  }
  console.log(`Создано веток: ${BOARDS.length}, постов: ${posts.length}.`);

  /* Голоса: сумма голосов кэшируется в Post.score */
  const votes: Array<{ postId: number; anonId: string; ipHash: string; value: number }> = [];
  for (const post of posts) {
    const voters = faker.helpers.arrayElements(visitors, faker.number.int({ min: 0, max: 24 }));
    const positiveBias = faker.number.float({ min: 0.35, max: 0.95 });
    for (const voter of voters) {
      votes.push({
        postId: post.id,
        anonId: voter.anonId,
        ipHash: voter.ipHash,
        value: chance(positiveBias) ? 1 : -1,
      });
    }
  }
  await prisma.vote.createMany({ data: votes });
  await prisma.$executeRaw`
    UPDATE "Post" p SET score = COALESCE((SELECT SUM(v.value) FROM "Vote" v WHERE v."postId" = p.id), 0)`;
  console.log(`Голосов: ${votes.length}.`);

  /* Комментарии с вложенностью */
  const commentable = posts.filter((_, index) => index % 10 !== 0); // в закреплённых правилах комментарии закрыты
  type SeedComment = { id: number; postId: number; createdAt: Date; depth: number };
  const comments: SeedComment[] = [];

  async function addComment(postId: number, parent: SeedComment | null, postCreatedAt: Date) {
    const author = pick(visitors);
    const base = parent ? parent.createdAt.getTime() : postCreatedAt.getTime();
    const createdAt = new Date(
      Math.min(now - 60_000, base + faker.number.int({ min: 2, max: 600 }) * 60_000),
    );
    const comment = await prisma.comment.create({
      data: {
        postId,
        parentId: parent?.id ?? null,
        body: makeCommentBody(),
        authorName: author.name,
        anonId: author.anonId,
        ipHash: author.ipHash,
        createdAt,
      },
    });
    const created = { id: comment.id, postId, createdAt, depth: parent ? parent.depth + 1 : 0 };
    comments.push(created);
    return created;
  }

  // Глубокая ветка из 9 уровней — чтобы было видно «Продолжить ветку».
  const deepPost = commentable[1];
  let deepParent: SeedComment | null = null;
  for (let level = 0; level < 9; level++) {
    deepParent = await addComment(deepPost.id, deepParent, deepPost.createdAt);
  }

  while (comments.length < 200) {
    const post = pick(commentable);
    const existing = comments.filter((comment) => comment.postId === post.id && comment.depth < 5);
    const parent = existing.length > 0 && chance(0.55) ? pick(existing) : null;
    await addComment(post.id, parent, post.createdAt);
  }
  console.log(`Комментариев: ${comments.length}.`);

  /* Удалённый контент для демонстрации модерации */
  const deletedAt = new Date(now - 2 * HOUR);
  // Посты идут по 10 на ветку; 34-й — обычный пост в «Юморе».
  const postToDelete = posts[34];
  await prisma.post.update({
    where: { id: postToDelete.id },
    data: { deletedAt, deletedById: adminId, deleteReason: "Спам или реклама" },
  });

  const parentIds = new Set(
    (
      await prisma.comment.findMany({
        where: { parentId: { not: null } },
        select: { parentId: true },
      })
    ).map((comment) => comment.parentId),
  );
  const withReplies = comments.find((comment) => parentIds.has(comment.id) && comment.depth === 0);
  const leaves = comments.filter((comment) => !parentIds.has(comment.id)).slice(0, 2);
  const commentsToDelete = [withReplies, ...leaves].filter(
    (comment): comment is SeedComment => !!comment,
  );
  await prisma.comment.updateMany({
    where: { id: { in: commentsToDelete.map((comment) => comment.id) } },
    data: { deletedAt, deletedById: adminId, deleteReason: "Оскорбления или травля" },
  });

  // Один обычный пост с закрытыми комментариями.
  await prisma.post.update({ where: { id: commentable[5].id }, data: { isLocked: true } });

  // Кэш количества неудалённых комментариев.
  await prisma.$executeRaw`
    UPDATE "Post" p SET "commentCount" = (
      SELECT COUNT(*) FROM "Comment" c WHERE c."postId" = p.id AND c."deletedAt" IS NULL
    )`;

  /* Жалобы */
  const reasons: ReportReason[] = ["SPAM", "OFFENSIVE", "ILLEGAL", "OFFTOPIC", "OTHER"];
  const liveComments = comments.filter(
    (comment) => !commentsToDelete.some((d) => d.id === comment.id),
  );
  const reportedPosts = faker.helpers.arrayElements(
    commentable.filter((post) => post.id !== postToDelete.id),
    4,
  );
  const reportedComments = faker.helpers.arrayElements(liveComments, 4);
  let reportCount = 0;
  for (const post of reportedPosts) {
    const count = faker.number.int({ min: 1, max: 3 });
    for (let i = 0; i < count; i++) {
      await prisma.report.create({
        data: {
          targetType: "POST",
          postId: post.id,
          reason: pick(reasons),
          details: chance(0.5) ? faker.lorem.sentence() : null,
          reporterAnonId: pick(visitors).anonId,
          createdAt: new Date(
            faker.number.int({ min: post.createdAt.getTime(), max: now - 60_000 }),
          ),
        },
      });
      reportCount++;
    }
  }
  for (const comment of reportedComments) {
    await prisma.report.create({
      data: {
        targetType: "COMMENT",
        commentId: comment.id,
        postId: comment.postId,
        reason: pick(reasons),
        details: chance(0.4) ? faker.lorem.sentence() : null,
        reporterAnonId: pick(visitors).anonId,
        createdAt: new Date(
          faker.number.int({ min: comment.createdAt.getTime(), max: now - 60_000 }),
        ),
      },
    });
    reportCount++;
  }
  // Обработанные жалобы: на удалённый пост (принята) и одна отклонённая.
  await prisma.report.create({
    data: {
      targetType: "POST",
      postId: postToDelete.id,
      reason: "SPAM",
      reporterAnonId: pick(visitors).anonId,
      status: "RESOLVED",
      resolvedById: adminId,
      resolvedAt: deletedAt,
      createdAt: new Date(deletedAt.getTime() - 30 * 60_000),
    },
  });
  const rejectedTarget = pick(commentable);
  await prisma.report.create({
    data: {
      targetType: "POST",
      postId: rejectedTarget.id,
      reason: "OFFTOPIC",
      details: "По-моему, это не по теме ветки",
      reporterAnonId: pick(visitors).anonId,
      status: "REJECTED",
      resolvedById: adminId,
      resolvedAt: new Date(now - 5 * HOUR),
      createdAt: new Date(now - 6 * HOUR),
    },
  });
  console.log(`Жалоб: ${reportCount + 2}.`);

  /* Баны: активный временный, бессрочный, истёкший и снятый */
  const [banTemp, banForever, banExpired, banRevoked] = visitors.slice(-4);
  const bans = await Promise.all([
    prisma.ban.create({
      data: {
        anonId: banTemp.anonId,
        ipHash: banTemp.ipHash,
        reason: "Спам ссылками в нескольких ветках",
        expiresAt: new Date(now + 7 * 24 * HOUR),
        createdById: adminId,
        createdAt: new Date(now - 3 * HOUR),
      },
    }),
    prisma.ban.create({
      data: {
        anonId: banForever.anonId,
        ipHash: banForever.ipHash,
        reason: "Незаконный контент",
        expiresAt: null,
        createdById: adminId,
        createdAt: new Date(now - 30 * HOUR),
      },
    }),
    prisma.ban.create({
      data: {
        anonId: banExpired.anonId,
        reason: "Флуд в комментариях",
        expiresAt: new Date(now - 24 * HOUR),
        createdById: adminId,
        createdAt: new Date(now - 48 * HOUR),
      },
    }),
    prisma.ban.create({
      data: {
        ipHash: banRevoked.ipHash,
        reason: "Оскорбления",
        expiresAt: new Date(now + 20 * 24 * HOUR),
        createdById: adminId,
        createdAt: new Date(now - 72 * HOUR),
        revokedAt: new Date(now - 60 * HOUR),
      },
    }),
  ]);
  console.log(`Банов: ${bans.length}.`);

  /* Журнал модерации */
  await prisma.moderationLog.createMany({
    data: [
      {
        staffId: adminId,
        action: "POST_DELETE",
        targetType: "POST",
        targetId: String(postToDelete.id),
        details: { reason: "Спам или реклама" },
        createdAt: deletedAt,
      },
      {
        staffId: adminId,
        action: "REPORT_RESOLVE",
        targetType: "POST",
        targetId: String(postToDelete.id),
        details: { decision: "delete" },
        createdAt: deletedAt,
      },
      ...commentsToDelete.map((comment) => ({
        staffId: adminId,
        action: "COMMENT_DELETE" as const,
        targetType: "COMMENT" as const,
        targetId: String(comment.id),
        details: { reason: "Оскорбления или травля" },
        createdAt: deletedAt,
      })),
      ...bans.map((ban) => ({
        staffId: adminId,
        action: "BAN_CREATE" as const,
        targetType: "BAN" as const,
        targetId: String(ban.id),
        details: { reason: ban.reason, expiresAt: ban.expiresAt?.toISOString() ?? null },
        createdAt: ban.createdAt,
      })),
      {
        staffId: adminId,
        action: "BAN_REVOKE",
        targetType: "BAN",
        targetId: String(bans[3].id),
        details: {},
        createdAt: new Date(now - 60 * HOUR),
      },
      {
        staffId: adminId,
        action: "REPORT_REJECT",
        targetType: "POST",
        targetId: String(rejectedTarget.id),
        details: {},
        createdAt: new Date(now - 5 * HOUR),
      },
    ],
  });
  console.log("Журнал модерации заполнен.");
}

async function main() {
  const admin = await seedAdmin();
  await seedDemoContent(admin.id);
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log("Seed завершён.");
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
