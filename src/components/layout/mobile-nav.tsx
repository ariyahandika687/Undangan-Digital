"use client";

import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";

import { Badge, Button, buttonVariants, Container } from "@/components/ui";
import type { NavItem } from "@/config/navigation";
import { easeOutExpo } from "@/lib/motion";

interface MobileNavProps {
  items: readonly NavItem[];
}

export function MobileNav({ items }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <div className="md:hidden">
      <Button
        variant="ghost"
        size="icon"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Tutup menu navigasi" : "Buka menu navigasi"}
        onClick={() => setOpen((prev) => !prev)}
      >
        {open ? (
          <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <Menu className="size-5" strokeWidth={1.75} aria-hidden="true" />
        )}
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: easeOutExpo }}
            className="absolute inset-x-0 top-full z-40 border-b border-border bg-background shadow-md"
          >
            <Container className="py-5">
              <nav aria-label="Navigasi mobile" className="flex flex-col gap-1">
                {items.map((item) =>
                  item.comingSoon ? (
                    <span
                      key={item.label}
                      aria-disabled="true"
                      className="flex items-center justify-between rounded-md px-3 py-2.5 text-sm text-muted-foreground"
                    >
                      <span>{item.label}</span>
                      <Badge size="sm" variant="default">
                        Segera
                      </Badge>
                    </span>
                  ) : (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="rounded-md px-3 py-2.5 text-sm font-medium text-foreground-secondary transition-colors hover:bg-surface-subtle hover:text-foreground"
                    >
                      {item.label}
                    </Link>
                  ),
                )}
              </nav>

              <div className="mt-4 flex flex-col gap-2.5 border-t border-border pt-4">
                <Link
                  href="/templates"
                  onClick={() => setOpen(false)}
                  className={buttonVariants({
                    variant: "primary",
                    size: "md",
                    fullWidth: true,
                  })}
                >
                  Buat Undangan
                </Link>
                <Button variant="outline" size="md" fullWidth disabled>
                  Masuk (Tahap Berikutnya)
                </Button>
              </div>
            </Container>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
