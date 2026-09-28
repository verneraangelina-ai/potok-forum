import { EyeOff, ShieldCheck } from "lucide-react";

import { BoardsNav } from "@/components/layout/boards-nav";
import { siteConfig } from "@/config/site";
import type { BoardSummary } from "@/lib/types";

export function Sidebar({ boards }: { boards: BoardSummary[] }) {
  return (
    <div className="sticky top-20 flex flex-col gap-4">
      <section className="glow-border rounded-2xl surface p-3">
        <BoardsNav boards={boards} />
      </section>
      <section className="rounded-2xl surface p-4 text-sm">
        <h2 className="mb-2 eyebrow">О форуме</h2>
        <p className="leading-relaxed text-muted-foreground">
          {siteConfig.name} — анонимный форум. Регистрация не нужна: просто выберите ветку и пишите.
        </p>
        <ul className="mt-3 space-y-2 text-muted-foreground">
          <li className="flex gap-2">
            <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />
            IP-адреса не хранятся в открытом виде.
          </li>
          <li className="flex gap-2">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
            За порядком следят модераторы. Нарушения можно отправить кнопкой «Пожаловаться».
          </li>
        </ul>
      </section>
    </div>
  );
}
