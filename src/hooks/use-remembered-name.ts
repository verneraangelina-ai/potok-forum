"use client";

import { useCallback } from "react";

const STORAGE_KEY = "potok:author-name";

/**
 * Имя автора запоминается только в браузере посетителя (localStorage),
 * чтобы не вводить его в каждой форме. На сервер отдельно не отправляется.
 */
export function useRememberedName() {
  const read = useCallback((): string => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) ?? "";
    } catch {
      return "";
    }
  }, []);

  const remember = useCallback((name: string | undefined) => {
    try {
      const value = name?.trim() ?? "";
      if (value) window.localStorage.setItem(STORAGE_KEY, value);
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Хранилище недоступно (приватный режим) — просто не запоминаем.
    }
  }, []);

  return { read, remember };
}
