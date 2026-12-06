import { Loader2 } from "lucide-react";
import type { ComponentPropsWithRef, ReactNode } from "react";

import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "accent"
  | "secondary"
  | "outline"
  | "ghost"
  | "destructive";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

const BASE_STYLES =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium rounded-md transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100 cursor-pointer select-none";

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover",
  accent:
    "bg-accent text-accent-foreground shadow-xs hover:bg-accent-hover hover:shadow-accent",
  secondary:
    "bg-surface-subtle text-foreground border border-border hover:bg-muted hover:border-border-strong",
  outline:
    "bg-transparent text-foreground border border-border-strong hover:bg-surface-subtle hover:border-foreground/30",
  ghost: "bg-transparent text-foreground-secondary hover:bg-muted hover:text-foreground",
  destructive:
    "bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive-hover",
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs tracking-wide",
  md: "h-10.5 px-5 text-sm",
  lg: "h-12 px-6 text-sm tracking-wide",
  icon: "size-10 p-0",
};

/**
 * Generates class names for button styling.
 * Exported so semantic links (`<Link>` / `<a>`) can share exact button styles.
 */
export function buttonVariants({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: ButtonStyleOptions = {}): string {
  return cn(
    BASE_STYLES,
    VARIANT_STYLES[variant],
    SIZE_STYLES[size],
    fullWidth && "w-full",
    className,
  );
}

export interface ButtonProps
  extends Omit<ComponentPropsWithRef<"button">, "children">,
    Omit<ButtonStyleOptions, "className"> {
  children?: ReactNode;
  isLoading?: boolean;
  loadingLabel?: string;
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  isLoading = false,
  loadingLabel,
  type = "button",
  disabled,
  className,
  children,
  ref,
  ...props
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={buttonVariants({ variant, size, fullWidth, className })}
      {...props}
    >
      {isLoading && (
        <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
      )}
      {isLoading && loadingLabel ? loadingLabel : children}
    </button>
  );
}
