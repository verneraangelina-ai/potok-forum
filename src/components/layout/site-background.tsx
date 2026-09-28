"use client";

import { useTheme } from "next-themes";

import GatewayFlow from "@/components/ui/gateway-flow";
import { useIsClient, useMediaQuery } from "@/hooks/use-media-query";

/**
 * Анимированный фон сайта (Gateway Flow). Рендерится только в браузере: режим берётся
 * из выбранной темы, а при prefers-reduced-motion анимация не запускается вовсе.
 */
export function SiteBackground() {
  const { resolvedTheme } = useTheme();
  const isClient = useIsClient();
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const isNarrow = useMediaQuery("(max-width: 640px)");

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-(--backdrop)">
      {isClient && !reducedMotion && resolvedTheme ? (
        <GatewayFlow
          key={resolvedTheme}
          mode={resolvedTheme === "light" ? "light" : "dark"}
          density={isNarrow ? 0.5 : 1}
          className="size-full"
        />
      ) : null}
      {/* Лёгкое затемнение, чтобы линии не спорили с текстом */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,var(--backdrop)_95%)] opacity-70" />
    </div>
  );
}
