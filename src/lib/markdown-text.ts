/**
 * Грубое превращение Markdown в обычный текст — для превью в карточках и таблицах.
 * Полноценный рендер делает компонент Markdown.
 */
export function markdownToPlainText(markdown: string): string {
  return (
    markdown
      // блоки кода
      .replace(/```[\s\S]*?```/g, " ")
      // картинки ![alt](url) → alt
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
      // ссылки [текст](url) → текст
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      // заголовки, цитаты, маркеры списков
      .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+[.)])\s+/gm, "")
      // горизонтальные линии
      .replace(/^\s*([-*_]\s*){3,}$/gm, " ")
      // выделение и инлайн-код
      .replace(/(\*\*|__|~~|`)/g, "")
      .replace(/(^|\s)[*_](\S[^*_]*)[*_](?=\s|$)/g, "$1$2")
      // HTML-теги
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

export function excerpt(markdown: string, maxLength = 280): string {
  const text = markdownToPlainText(markdown);
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > maxLength * 0.6 ? lastSpace : maxLength).trimEnd()}…`;
}
