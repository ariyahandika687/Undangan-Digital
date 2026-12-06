import type { ComponentPropsWithRef } from "react";

import { cn } from "@/lib/cn";

export type BadgeVariant =
  | "default"
  | "accent"
  | "solid"
  | "outline"
  | "success"
  | "warning"
  | "destructive";

export type BadgeSize = "sm" | "md";

const BADGE_VARIANT_STYLES: Record<BadgeVariant, string> = {
  default: "bg-muted text-foreground-secondary border-transparent",
  accent: "bg-accent-soft text-accent border-accent-border",
  solid: "bg-primary text-primary-foreground border-transparent",
  outline: "bg-transparent text-foreground-secondary border-border-strong",
  success: "bg-success-soft text-success border-success-border",
  warning: "bg-warning-soft text-warning border-warning-border",
  destructive:
    "bg-destructive-soft text-destructive border-destructive-border",
};

const BADGE_DOT_STYLES: Record<BadgeVariant, string> = {
  default: "bg-muted-foreground",
  accent: "bg-accent",
  solid: "bg-primary-foreground",
  outline: "bg-muted-foreground",
  success: "bg-success",
  warning: "bg-warning",
  destructive: "bg-destructive",
};

const BADGE_SIZE_STYLES: Record<BadgeSize, string> = {
  sm: "px-2.5 py-0.5 text-[11px]",
  md: "px-3 py-1 text-xs",
};

export interface BadgeProps extends ComponentPropsWithRef<"span"> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
}

export function Badge({
  variant = "default",
  size = "md",
  dot = false,
  className,
  children,
  ref,
  ...props
}: BadgeProps) {
  return (
    <span
      ref={ref}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill border font-medium leading-none tracking-wide whitespace-nowrap",
        BADGE_VARIANT_STYLES[variant],
        BADGE_SIZE_STYLES[size],
        className,
      )}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn("size-1.5 rounded-full", BADGE_DOT_STYLES[variant])}
        />
      )}
      {children}
    </span>
  );
}
