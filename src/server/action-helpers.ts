import "server-only";

import { z } from "zod";

import { failure, type ActionFailure } from "@/lib/action-result";

/** Превращает ошибку zod в ответ действия с ошибками по полям. */
export function validationFailure(error: z.ZodError): ActionFailure {
  const flat = z.flattenError(error);
  return failure(flat.formErrors[0] ?? "Проверьте правильность заполнения формы.", {
    fieldErrors: flat.fieldErrors,
  });
}

export function formString(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);
  return typeof value === "string" ? value : undefined;
}

export function formFile(formData: FormData, name: string): File | undefined {
  const value = formData.get(name);
  return value instanceof File && value.size > 0 ? value : undefined;
}
