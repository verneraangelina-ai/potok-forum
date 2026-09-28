import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

import { PrismaClient } from "@/generated/prisma/client";

type DbGlobals = { pgPool?: Pool; prisma?: PrismaClient };
const globalForDb = globalThis as typeof globalThis & DbGlobals;

/**
 * Общий пул соединений: его использует и Prisma (через драйвер-адаптер),
 * и rate-limiter-flexible. Соединения открываются лениво, при первом запросе.
 */
export const pgPool: Pool =
  globalForDb.pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });

export const prisma: PrismaClient =
  globalForDb.prisma ?? new PrismaClient({ adapter: new PrismaPg(pgPool) });

if (process.env.NODE_ENV !== "production") {
  globalForDb.pgPool = pgPool;
  globalForDb.prisma = prisma;
}
