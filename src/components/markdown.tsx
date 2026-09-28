import { ImageIcon } from "lucide-react";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";

const EXTERNAL_REL = "nofollow ugc noopener noreferrer";

function isExternal(href: string | undefined): boolean {
  return !!href && /^(https?:)?\/\//i.test(href);
}

const components: Components = {
  a({ href, children }) {
    return isExternal(href) ? (
      <a href={href} target="_blank" rel={EXTERNAL_REL}>
        {children}
      </a>
    ) : (
      <a href={href}>{children}</a>
    );
  },
  // Сторонние картинки не встраиваем: они раскрывали бы IP читателей чужим серверам.
  img({ src, alt }) {
    if (typeof src !== "string" || !src) return null;
    return (
      <a
        href={src}
        target="_blank"
        rel={EXTERNAL_REL}
        className="inline-flex items-center gap-1 align-middle"
      >
        <ImageIcon className="size-3.5" aria-hidden />
        {alt || "изображение"}
      </a>
    );
  },
};

type MarkdownProps = {
  children: string;
  className?: string;
};

/**
 * Markdown пользователя: GFM, без сырого HTML (skipHtml) и с санитизацией rehype-sanitize.
 * Работает и на сервере, и в браузере (превью в форме).
 */
export function Markdown({ children, className }: MarkdownProps) {
  return (
    <div className={cn("markdown text-sm sm:text-[0.9375rem]", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeSanitize, defaultSchema]]}
        skipHtml
        components={components}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
