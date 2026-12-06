import { AlertCircle } from "lucide-react";
import { useId, type ComponentPropsWithRef } from "react";

import { cn } from "@/lib/cn";

export type TextareaResize = "none" | "vertical" | "both";

const RESIZE_STYLES: Record<TextareaResize, string> = {
  none: "resize-none",
  vertical: "resize-y",
  both: "resize",
};

export interface TextareaProps extends ComponentPropsWithRef<"textarea"> {
  label?: string;
  hint?: string;
  error?: string;
  resize?: TextareaResize;
  wrapperClassName?: string;
}

export function Textarea({
  id,
  label,
  hint,
  error,
  resize = "vertical",
  rows = 4,
  required,
  disabled,
  className,
  wrapperClassName,
  "aria-describedby": ariaDescribedBy,
  ref,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const hintId = hint ? `${textareaId}-hint` : undefined;
  const errorId = error ? `${textareaId}-error` : undefined;
  const describedBy =
    [ariaDescribedBy, errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", wrapperClassName)}>
      {label && (
        <label
          htmlFor={textareaId}
          className="text-sm font-medium text-foreground"
        >
          {label}
          {required && (
            <span className="ml-0.5 text-accent" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        required={required}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          "min-h-24 w-full rounded-md border bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-foreground shadow-xs transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-muted-foreground/75 focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-muted-foreground motion-reduce:transition-none",
          error
            ? "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20"
            : "border-input hover:border-border-strong",
          RESIZE_STYLES[resize],
          className,
        )}
        {...props}
      />

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 text-xs text-destructive"
        >
          <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
