import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

export type SectionHeadingAlign = "left" | "center";
export type SectionHeadingLevel = "h1" | "h2" | "h3";
export type SectionHeadingSize = "sm" | "md" | "lg";

const TITLE_SIZE_STYLES: Record<SectionHeadingSize, string> = {
  sm: "text-2xl sm:text-3xl",
  md: "text-3xl sm:text-4xl",
  lg: "text-4xl sm:text-5xl lg:text-[3.5rem]",
};

export interface SectionHeadingProps {
  id?: string;
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: SectionHeadingAlign;
  as?: SectionHeadingLevel;
  size?: SectionHeadingSize;
  action?: ReactNode;
  className?: string;
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  align = "left",
  as: HeadingTag = "h2",
  size = "md",
  action,
  className,
}: SectionHeadingProps) {
  const isCentered = align === "center";

  return (
    <div
      className={cn(
        "flex flex-col gap-4",
        isCentered
          ? "mx-auto max-w-2xl items-center text-center"
          : "sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className={cn("flex flex-col", isCentered ? "items-center" : "max-w-2xl")}>
        {eyebrow && (
          <p className="text-[11px] font-semibold tracking-[0.22em] text-accent uppercase">
            {eyebrow}
          </p>
        )}

        <HeadingTag
          id={id}
          className={cn(
            "font-serif leading-[1.1] font-medium tracking-tight text-balance text-foreground",
            eyebrow && "mt-2.5",
            TITLE_SIZE_STYLES[size],
          )}
        >
          {title}
        </HeadingTag>

        {description && (
          <p
            className={cn(
              "mt-3.5 text-sm leading-relaxed text-pretty text-muted-foreground sm:text-base",
              isCentered ? "max-w-xl" : "max-w-xl",
            )}
          >
            {description}
          </p>
        )}
      </div>

      {!isCentered && action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
