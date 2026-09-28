import Link from "next/link";

import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/** Знак «сходящиеся потоки» — повторяет мотив анимированного фона. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-7", className)}>
      <rect width="32" height="32" rx="8" className="fill-foreground" />
      <g
        fill="none"
        className="stroke-background"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeDasharray="0.5 2.6"
      >
        <path d="M4 7 C10 7 13 16 16 16" />
        <path d="M4 12 C10 12 13 16 16 16" />
        <path d="M4 20 C10 20 13 16 16 16" />
        <path d="M4 25 C10 25 13 16 16 16" />
        <path d="M28 7 C22 7 19 16 16 16" />
        <path d="M28 12 C22 12 19 16 16 16" />
        <path d="M28 20 C22 20 19 16 16 16" />
        <path d="M28 25 C22 25 19 16 16 16" />
      </g>
      <circle cx="16" cy="16" r="2" className="fill-background" />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("group flex items-center gap-2.5 rounded-lg outline-none", className)}
      aria-label={`${siteConfig.name} — на главную`}
    >
      <LogoMark className="transition-transform duration-500 group-hover:rotate-180" />
      <span className="text-lg display-title tracking-[0.28em]">{siteConfig.name}</span>
    </Link>
  );
}
