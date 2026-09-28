import { NextResponse, type NextRequest } from "next/server";

import { ANON_COOKIE_NAME, anonCookieOptions, isValidAnonId } from "@/lib/anon-cookie";
import { STAFF_COOKIE_NAME, verifyStaffSession } from "@/server/auth/session-token";

/**
 * 1. Первая линия защиты /admin: без валидной подписанной сессии — на страницу входа.
 *    Вторая линия (проверка по базе и роли) — в каждом серверном компоненте и Server Action.
 * 2. Выдаёт посетителю cookie anon_id (случайный UUID на год) при первом визите.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const session = await verifyStaffSession(request.cookies.get(STAFF_COOKIE_NAME)?.value);
    if (!session) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/admin/login";
      loginUrl.search = "";
      if (pathname !== "/admin") loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (isValidAnonId(request.cookies.get(ANON_COOKIE_NAME)?.value)) {
    return NextResponse.next();
  }

  // Новый посетитель: cookie ставится в ответ и сразу прокидывается в текущий запрос,
  // чтобы серверные компоненты увидели anon_id уже при первом рендере.
  const anonId = crypto.randomUUID();
  const requestHeaders = new Headers(request.headers);
  const existing = requestHeaders.get("cookie");
  requestHeaders.set(
    "cookie",
    existing ? `${existing}; ${ANON_COOKIE_NAME}=${anonId}` : `${ANON_COOKIE_NAME}=${anonId}`,
  );
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.cookies.set(ANON_COOKIE_NAME, anonId, anonCookieOptions);
  return response;
}

export const config = {
  matcher: [
    // Всё, кроме статики Next.js, загруженных картинок и файлов из public
    "/((?!_next/static|_next/image|uploads/|favicon.ico|.*[.](?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
