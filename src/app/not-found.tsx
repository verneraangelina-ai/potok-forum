import { Home } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/layout/logo";
import { SiteBackground } from "@/components/layout/site-background";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <SiteBackground />
      <main className="relative z-10 flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
        <Logo />
        <div className="glow-border flex max-w-md flex-col items-center gap-3 rounded-2xl surface px-8 py-10">
          <p className="text-6xl display-title">404</p>
          <h1 className="text-lg font-medium">Страница не найдена</h1>
          <p className="text-sm text-muted-foreground">
            Возможно, её удалили или адрес набран с ошибкой.
          </p>
          <Button asChild className="mt-2">
            <Link href="/">
              <Home />
              На главную
            </Link>
          </Button>
        </div>
      </main>
    </>
  );
}
