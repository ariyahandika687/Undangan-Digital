import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { cn } from "@/lib/cn";

export type ContainerSize = "sm" | "md" | "lg" | "xl" | "full";
export type ContainerElement =
  | "div"
  | "section"
  | "main"
  | "header"
  | "footer"
  | "article";

const CONTAINER_SIZE_STYLES: Record<ContainerSize, string> = {
  sm: "max-w-3xl",
  md: "max-w-5xl",
  lg: "max-w-6xl",
  xl: "max-w-7xl",
  full: "max-w-none",
};

export interface ContainerProps extends ComponentPropsWithoutRef<"div"> {
  as?: ContainerElement;
  size?: ContainerSize;
  children: ReactNode;
}

export function Container({
  as: Component = "div",
  size = "lg",
  className,
  children,
  ...props
}: ContainerProps) {
  return (
    <Component
      className={cn(
        "mx-auto w-full px-5 sm:px-8 lg:px-10",
        CONTAINER_SIZE_STYLES[size],
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
