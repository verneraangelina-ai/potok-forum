"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { NETWORK_ERROR } from "@/lib/client-feedback";
import { loginSchema, type LoginInput } from "@/lib/validation/admin";
import { login } from "@/server/actions/auth";

const labelClass = "text-xs font-light tracking-widest text-muted-foreground uppercase";

export function LoginForm({ next }: { next?: string }) {
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    try {
      // При успехе действие делает redirect, и сюда управление не возвращается.
      const result = await login(values, next);
      if (!result.ok) form.setError("root", { message: result.error });
    } catch {
      form.setError("root", { message: NETWORK_ERROR });
    }
  }

  const { isSubmitting, errors } = form.formState;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-5">
        <Field data-invalid={!!errors.username}>
          <FieldLabel htmlFor="login-username" className={labelClass}>
            Логин
          </FieldLabel>
          <Input
            id="login-username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="moderator"
            className="h-10 bg-background/60"
            aria-invalid={!!errors.username}
            autoFocus
            {...form.register("username")}
          />
          <FieldError errors={[errors.username]} />
        </Field>
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="login-password" className={labelClass}>
            Пароль
          </FieldLabel>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              className="h-10 bg-background/60 pr-10"
              aria-invalid={!!errors.password}
              {...form.register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          <FieldError errors={[errors.password]} />
        </Field>
        {errors.root ? (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.message}
          </p>
        ) : null}
        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="mt-1 h-10 w-full text-sm font-light tracking-widest uppercase"
        >
          {isSubmitting ? <Spinner /> : <LogIn />}
          Войти
        </Button>
      </FieldGroup>
    </form>
  );
}
