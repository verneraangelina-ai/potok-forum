import Link from "next/link";

import { siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background/60 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:px-6">
        <p>
          <span className="display-title tracking-[0.2em] text-foreground">{siteConfig.name}</span>{" "}
          · {siteConfig.tagline.toLowerCase()} без регистрации
        </p>
        <nav className="flex gap-4" aria-label="Нижнее меню">
          <Link href="/boards" className="hover:text-foreground">
            Все ветки
          </Link>
          <Link href="/admin" className="hover:text-foreground" prefetch={false}>
            Вход для модераторов
          </Link>
        </nav>
      </div>
    </footer>
  );
}
