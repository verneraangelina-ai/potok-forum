import "server-only";

import type { BanNotice } from "@/lib/action-result";
import { prisma } from "@/server/db";
import type { AnonIdentity } from "@/server/identity";

/**
 * Действующий бан по anonId или ipHash. Если банов несколько, возвращается самый долгий
 * (бессрочный важнее временного).
 */
export async function findActiveBan(identity: AnonIdentity): Promise<BanNotice | null> {
  const now = new Date();
  const bans = await prisma.ban.findMany({
    where: {
      revokedAt: null,
      AND: [
        { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        { OR: [{ anonId: identity.anonId }, { ipHash: identity.ipHash }] },
      ],
    },
    select: { reason: true, expiresAt: true },
  });
  if (bans.length === 0) return null;
  const longest =
    bans.find((ban) => ban.expiresAt === null) ??
    bans.reduce((a, b) => ((a.expiresAt?.getTime() ?? 0) >= (b.expiresAt?.getTime() ?? 0) ? a : b));
  return { reason: longest.reason, expiresAt: longest.expiresAt?.toISOString() ?? null };
}
