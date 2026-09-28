import type { ReactNode } from "react";

import { SiteBackground } from "@/components/layout/site-background";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Sidebar } from "@/components/layout/sidebar";
import { getCurrentStaff } from "@/server/auth/staff";
import { listBoards } from "@/server/queries/boards";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const [boards, staff] = await Promise.all([listBoards(), getCurrentStaff()]);

  return (
    <>
      <SiteBackground />
      <div className="relative z-10 flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only rounded-md bg-background px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
        >
          К содержимому
        </a>
        <SiteHeader boards={boards} staff={staff} />
        <div className="mx-auto flex w-full max-w-6xl flex-1 gap-6 px-3 py-5 sm:px-6 sm:py-6">
          <main id="main" className="min-w-0 flex-1">
            {children}
          </main>
          <aside className="hidden w-72 shrink-0 lg:block" aria-label="Боковая панель">
            <Sidebar boards={boards} />
          </aside>
        </div>
        <SiteFooter />
      </div>
    </>
  );
}
