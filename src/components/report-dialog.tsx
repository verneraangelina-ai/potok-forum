"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Flag } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { BanNotice } from "@/components/forms/ban-notice";
import { Honeypot } from "@/components/forms/honeypot";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ReportReason, type ReportTargetType } from "@/generated/prisma/enums";
import type { BanNotice as BanNoticeData } from "@/lib/action-result";
import { NETWORK_ERROR } from "@/lib/client-feedback";
import { LIMITS, REPORT_REASON_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { reportSchema, type ReportInput } from "@/lib/validation/public";
import { createReport } from "@/server/actions/reports";

type ReportButtonProps = {
  targetType: ReportTargetType;
  targetId: number;
  className?: string;
};

const REASONS = Object.values(ReportReason);

export function ReportButton({ targetType, targetId, className }: ReportButtonProps) {
  const [open, setOpen] = useState(false);
  const noun = targetType === "POST" ? "пост" : "комментарий";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn("text-muted-foreground", className)}
          aria-label={`Пожаловаться на ${noun}`}
        >
          <Flag aria-hidden />
          <span className="hidden sm:inline">Пожаловаться</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Пожаловаться на {noun}</DialogTitle>
          <DialogDescription>
            Жалоба уйдёт модераторам. Автор не узнает, кто её отправил.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <ReportForm targetType={targetType} targetId={targetId} onDone={() => setOpen(false)} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ReportForm({ targetType, targetId, onDone }: ReportButtonProps & { onDone: () => void }) {
  const [ban, setBan] = useState<BanNoticeData | null>(null);
  const form = useForm<ReportInput>({
    resolver: zodResolver(reportSchema),
    defaultValues: { targetType, targetId, details: "", website: "" },
  });

  async function onSubmit(values: ReportInput) {
    try {
      const result = await createReport(values);
      if (!result.ok) {
        if (result.ban) setBan(result.ban);
        else form.setError("root", { message: result.error });
        return;
      }
      toast.success(result.message ?? "Жалоба отправлена. Спасибо!");
      onDone();
    } catch {
      form.setError("root", { message: NETWORK_ERROR });
    }
  }

  const { isSubmitting, errors } = form.formState;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="relative" noValidate>
      <Honeypot registration={form.register("website")} />
      <FieldGroup>
        {ban ? <BanNotice ban={ban} /> : null}
        <Controller
          control={form.control}
          name="reason"
          render={({ field, fieldState }) => (
            <FieldSet data-invalid={fieldState.invalid}>
              <FieldLegend variant="label">Причина</FieldLegend>
              <RadioGroup
                name={field.name}
                value={field.value ?? ""}
                onValueChange={field.onChange}
                aria-invalid={fieldState.invalid}
              >
                {REASONS.map((reason) => (
                  <Field key={reason} orientation="horizontal">
                    <RadioGroupItem value={reason} id={`report-${targetId}-${reason}`} />
                    <FieldLabel htmlFor={`report-${targetId}-${reason}`} className="font-normal">
                      {REPORT_REASON_LABELS[reason]}
                    </FieldLabel>
                  </Field>
                ))}
              </RadioGroup>
              <FieldError errors={[fieldState.error]} />
            </FieldSet>
          )}
        />
        <Field data-invalid={!!errors.details}>
          <FieldLabel htmlFor={`report-${targetId}-details`}>
            Комментарий <span className="font-normal text-muted-foreground">(необязательно)</span>
          </FieldLabel>
          <Textarea
            id={`report-${targetId}-details`}
            rows={3}
            maxLength={LIMITS.reportDetails}
            placeholder="Что именно не так?"
            aria-invalid={!!errors.details}
            {...form.register("details")}
          />
          <FieldError errors={[errors.details]} />
        </Field>
        {errors.root ? <FieldError>{errors.root.message}</FieldError> : null}
      </FieldGroup>
      <DialogFooter className="mt-6">
        <DialogClose asChild>
          <Button type="button" variant="ghost">
            Отмена
          </Button>
        </DialogClose>
        <Button type="submit" disabled={isSubmitting || !!ban}>
          {isSubmitting ? <Spinner /> : <Flag />}
          Отправить жалобу
        </Button>
      </DialogFooter>
    </form>
  );
}
