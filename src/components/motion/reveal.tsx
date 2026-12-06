"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

import { fadeUp, staggerContainer } from "@/lib/motion";

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Animate when scrolled into view (default) or immediately on mount. */
  trigger?: "inView" | "mount";
  delay?: number;
}

/** Fade-up reveal for a single block. */
export function Reveal({
  children,
  className,
  trigger = "inView",
  delay = 0,
}: RevealProps) {
  const animateProps =
    trigger === "mount"
      ? { animate: "visible" as const }
      : { whileInView: "visible" as const, viewport: { once: true, margin: "-80px" } };

  return (
    <motion.div
      className={className}
      variants={fadeUp}
      initial="hidden"
      transition={{ delay }}
      {...animateProps}
    >
      {children}
    </motion.div>
  );
}

interface RevealGroupProps {
  children: ReactNode;
  className?: string;
  stagger?: number;
  delay?: number;
}

/** Container that staggers its <RevealItem /> children on mount. */
export function RevealGroup({
  children,
  className,
  stagger = 0.08,
  delay = 0,
}: RevealGroupProps) {
  return (
    <motion.div
      className={className}
      variants={staggerContainer(stagger, delay)}
      initial="hidden"
      animate="visible"
    >
      {children}
    </motion.div>
  );
}

export function RevealItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div className={className} variants={fadeUp}>
      {children}
    </motion.div>
  );
}
