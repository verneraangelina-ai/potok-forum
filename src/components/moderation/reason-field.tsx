"use client";

import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { DELETE_REASON_PRESETS, LIMITS } from "@/lib/constants";

export type ReasonValue = { preset: string; custom: string };

export const CUSTOM_REASON = "__custom";
export const initialReason: ReasonValue = { preset: DELETE_REASON_PRESETS[0], custom: "" };

export function resolveReason(value: ReasonValue): string {
  return (value.preset === CUSTOM_REASON ? value.custom : value.preset).trim();
}

/** Причина: готовый вариант из списка или свой текст. */
export function ReasonField({
  id,
  value,
  onChange,
  error,
  legend = "Причина",
}: {
  id: string;
  value: ReasonValue;
  onChange: (value: ReasonValue) => void;
  error?: string;
  legend?: string;
}) {
  return (
    <FieldSet data-invalid={!!error}>
      <FieldLegend variant="label">{legend}</FieldLegend>
      <RadioGroup
        value={value.preset}
        onValueChange={(preset) => onChange({ ...value, preset })}
        className="gap-2"
      >
        {DELETE_REASON_PRESETS.map((preset, index) => (
          <Field key={preset} orientation="horizontal">
            <RadioGroupItem value={preset} id={`${id}-preset-${index}`} />
            <FieldLabel htmlFor={`${id}-preset-${index}`} className="font-normal">
              {preset}
            </FieldLabel>
          </Field>
        ))}
        <Field orientation="horizontal">
          <RadioGroupItem value={CUSTOM_REASON} id={`${id}-preset-custom`} />
          <FieldLabel htmlFor={`${id}-preset-custom`} className="font-normal">
            Своя причина
          </FieldLabel>
        </Field>
      </RadioGroup>
      {value.preset === CUSTOM_REASON ? (
        <Textarea
          aria-label="Своя причина"
          rows={2}
          autoFocus
          maxLength={LIMITS.reason}
          value={value.custom}
          onChange={(event) => onChange({ ...value, custom: event.target.value })}
          placeholder="Опишите причину"
          aria-invalid={!!error}
        />
      ) : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </FieldSet>
  );
}
