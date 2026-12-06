import type { ComponentPropsWithoutRef, ComponentPropsWithRef } from "react";

import { cn } from "@/lib/cn";

export type CardVariant = "default" | "subtle" | "elevated" | "outline";
export type CardPadding = "none" | "sm" | "md" | "lg";

const CARD_VARIANT_STYLES: Record<CardVariant, string> = {
  default: "bg-card text-card-foreground border border-border",
  subtle: "bg-surface-subtle text-card-foreground border border-border/80",
  elevated: "bg-card text-card-foreground border border-border shadow-sm",
  outline: "bg-transparent text-card-foreground border border-border-strong",
};

const CARD_PADDING_STYLES: Record<CardPadding, string> = {
  none: "",
  sm: "p-4 sm:p-5",
  md: "p-6",
  lg: "p-6 sm:p-8",
};

export interface CardProps extends ComponentPropsWithRef<"div"> {
  variant?: CardVariant;
  padding?: CardPadding;
  interactive?: boolean;
}

export function Card({
  variant = "default",
  padding = "md",
  interactive = false,
  className,
  ref,
  ...props
}: CardProps) {
  return (
    <div
      ref={ref}
      className={cn(
        "rounded-lg",
        CARD_VARIANT_STYLES[variant],
        CARD_PADDING_STYLES[padding],
        interactive &&
          "transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-accent-border hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ref,
  ...props
}: ComponentPropsWithRef<"div">) {
  return (
    <div
      ref={ref}
      className={cn("flex flex-col gap-1.5", className)}
      {...props}
    />
  );
}

export interface CardTitleProps extends ComponentPropsWithoutRef<"h3"> {
  as?: "h2" | "h3" | "h4" | "p";
  editorial?: boolean;
}

export function CardTitle({
  as: Component = "h3",
  editorial = false,
  className,
  ...props
}: CardTitleProps) {
  return (
    <Component
      className={cn(
        editorial
          ? "font-serif text-2xl leading-snug font-medium tracking-tight text-foreground"
          : "text-base leading-snug font-semibold tracking-tight text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ref,
  ...props
}: ComponentPropsWithRef<"p">) {
  return (
    <p
      ref={ref}
      className={cn("text-sm leading-relaxed text-muted-foreground", className)}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ref,
  ...props
}: ComponentPropsWithRef<"div">) {
  return <div ref={ref} className={cn("mt-4", className)} {...props} />;
}

export function CardFooter({
  className,
  ref,
  ...props
}: ComponentPropsWithRef<"div">) {
  return (
    <div
      ref={ref}
      className={cn(
        "mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4",
        className,
      )}
      {...props}
    />
  );
}
