import { useId, type ComponentProps } from "react";
import { cn } from "./cn";

/**
 * Labelled text field. 16px text (so phones do not zoom in), 44px tall, and an edge strong enough
 * to see (--field-border is 4.1:1 on light and 5.6:1 on dark; the hairline would fail the 3:1 rule).
 * Errors are linked to the input with aria-describedby and announced with role="alert".
 */
export function Field({
  label,
  hint,
  error,
  className,
  id,
  ...props
}: Omit<ComponentProps<"input">, "id"> & {
  id?: string;
  label: string;
  hint?: string;
  error?: string;
}) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={inputId} className="text-xs tracking-[0.06em] text-muted">
        {label}
        {props.required ? <span aria-hidden="true"> *</span> : null}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          "min-h-[44px] rounded-[10px] border bg-surface px-3 text-base text-ink placeholder:text-muted",
          error ? "border-danger" : "border-field",
        )}
        {...props}
      />
      {hint ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
