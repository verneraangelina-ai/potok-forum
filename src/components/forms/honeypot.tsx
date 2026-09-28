import type { UseFormRegisterReturn } from "react-hook-form";

/**
 * Поле-ловушка для ботов. Спрятано от людей и скринридеров; если оно заполнено,
 * сервер отклоняет отправку.
 */
export function Honeypot({ registration }: { registration: UseFormRegisterReturn }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute -left-[10000px] h-px w-px overflow-hidden opacity-0"
    >
      <label>
        Сайт (не заполняйте)
        <input type="text" tabIndex={-1} autoComplete="off" {...registration} />
      </label>
    </div>
  );
}
