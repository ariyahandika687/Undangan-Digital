"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * Global Motion configuration.
 * `reducedMotion="user"` respects the OS-level prefers-reduced-motion setting:
 * transform/layout animations are disabled while opacity transitions remain.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
