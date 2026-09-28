/**
 * Подпись и проверка JWT сессии сотрудника (jose, HS256).
 * Модуль без "server-only": он используется и в proxy, и в серверном коде.
 */
import { jwtVerify, SignJWT } from "jose";
import { z } from "zod";

export const STAFF_COOKIE_NAME = "staff_session";
export const STAFF_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export const staffCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
  maxAge: STAFF_SESSION_TTL_SECONDS,
} as const;

const payloadSchema = z.object({
  sub: z.string().regex(/^\d+$/),
  role: z.enum(["ADMIN", "MODERATOR"]),
  username: z.string(),
  sv: z.number().int(),
});

export type StaffSessionPayload = z.infer<typeof payloadSchema>;

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET не задан или короче 32 символов");
  }
  return new TextEncoder().encode(secret);
}

export async function signStaffSession(payload: StaffSessionPayload): Promise<string> {
  return new SignJWT({ role: payload.role, username: payload.username, sv: payload.sv })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${STAFF_SESSION_TTL_SECONDS}s`)
    .sign(secretKey());
}

export async function verifyStaffSession(
  token: string | undefined,
): Promise<StaffSessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    const parsed = payloadSchema.safeParse(payload);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
