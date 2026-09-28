import { ArrowLeft, ShieldHalf } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/admin/login-form";
import { SiteBackground } from "@/components/layout/site-background";
import { siteConfig } from "@/config/site";
import { getCurrentStaff } from "@/server/auth/staff";

export const metadata: Metadata = { title: "Вход" };

const TITLE_WORDS = ["Вход", "для", "модераторов"];

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  // Уже вошедшего сотрудника (с проверкой по базе) сразу отправляем в панель.
  if (await getCurrentStaff()) redirect("/admin");
  const next = (await searchParams).next;

  return (
    <>
      <SiteBackground />
      <main className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-4 py-12">
        <div className="glow-border w-full max-w-md rounded-2xl surface p-7 shadow-2xl md:p-8">
          <div className="mb-8 text-center">
            <div className="mb-6 inline-flex size-12 items-center justify-center rounded-xl border border-border bg-background/50 shadow-inner">
              <ShieldHalf className="size-6" strokeWidth={1.5} aria-hidden />
            </div>
            <h1 className="mb-3 flex flex-wrap justify-center gap-x-2 text-3xl leading-tight display-title md:text-4xl">
              {TITLE_WORDS.map((word, index) => (
                <span key={word} className="inline-block overflow-hidden pt-1">
                  <span
                    className="inline-block animate-in duration-1000 ease-out fill-mode-both slide-in-from-bottom-[120%]"
                    style={{ animationDelay: `${150 + index * 150}ms` }}
                  >
                    {word}
                  </span>
                </span>
              ))}
            </h1>
            <p className="text-sm leading-relaxed font-light text-muted-foreground">
              Панель модерации форума «{siteConfig.name}». Вход только для сотрудников — посетителям
              регистрация не нужна.
            </p>
          </div>
          <LoginForm next={typeof next === "string" ? next : undefined} />
        </div>
        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-1.5 text-xs tracking-widest text-muted-foreground uppercase transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Вернуться на форум
        </Link>
      </main>
    </>
  );
}
