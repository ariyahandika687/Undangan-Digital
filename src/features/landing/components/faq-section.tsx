"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import { Container, SectionHeading } from "@/components/ui";
import { FAQ_ITEMS } from "@/features/landing/data/landing-content";
import { cn } from "@/lib/cn";
import { easeOutExpo } from "@/lib/motion";

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

  const toggleItem = (id: string) => {
    setOpenId((current) => (current === id ? null : id));
  };

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="scroll-mt-20 py-16 sm:py-22"
    >
      <Container size="md">
        <SectionHeading
          id="faq-heading"
          align="center"
          eyebrow="Pertanyaan Umum"
          title="Hal yang paling sering ditanyakan."
          description="Ringkasan informasi seputar kustomisasi mandiri, kategori acara, layanan desain custom, dan fitur interaktif undangan."
        />

        <div className="mt-10 divide-y divide-border rounded-xl border border-border bg-surface">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `${item.id}-panel`;
            const triggerId = `${item.id}-trigger`;

            return (
              <div key={item.id}>
                <h3>
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(item.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-5 text-left transition-colors hover:bg-surface-subtle/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-7"
                  >
                    <span className="text-sm font-semibold text-foreground sm:text-base">
                      {item.question}
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        "size-4 shrink-0 text-muted-foreground transition-transform duration-250 motion-reduce:transition-none",
                        isOpen && "rotate-180 text-accent",
                      )}
                    />
                  </button>
                </h3>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: easeOutExpo }}
                      className="overflow-hidden"
                    >
                      <p className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground sm:px-7 sm:pb-6">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
