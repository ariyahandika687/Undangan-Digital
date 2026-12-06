import { AlertCircle } from "lucide-react";
import { useId, type ComponentPropsWithRef, type ReactNode } from "react";

import { cn } from "@/lib/cn";

export type InputSize = "sm" | "md" | "lg";

const INPUT_SIZE_STYLES: Record<InputSize, string> = {
  sm: "h-9 text-xs",
  md: "h-10.5 text-sm",
  lg: "h-12 text-sm",
};

export interface InputProps extends ComponentPropsWithRef<"input"> {
  label?: string;
  hint?: string;
  error?: string;
  inputSize?: InputSize;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  wrapperClassName?: string;
}

export function Input({
  id,
  label,
  hint,
  error,
  inputSize = "md",
  leadingIcon,
  trailingIcon,
  required,
  disabled,
  className,
  wrapperClassName,
  "aria-describedby": ariaDescribedBy,
  ref,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy =
    [ariaDescribedBy, errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", wrapperClassName)}>
      {label && (
        <label
          htmlFor={inputId}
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

      <div className="relative flex items-center">
        {leadingIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 flex items-center text-muted-foreground"
          >
            {leadingIcon}
          </span>
        )}

        <input
          ref={ref}
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "w-full rounded-md border bg-surface text-foreground shadow-xs transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-muted-foreground/75 focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-muted-foreground motion-reduce:transition-none",
            error
              ? "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20"
              : "border-input hover:border-border-strong",
            INPUT_SIZE_STYLES[inputSize],
            leadingIcon ? "pl-10" : "px-3.5",
            trailingIcon ? "pr-10" : "pr-3.5",
            className,
          )}
          {...props}
        />

        {trailingIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3.5 flex items-center text-muted-foreground"
          >
            {trailingIcon}
          </span>
        )}
      </div>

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
