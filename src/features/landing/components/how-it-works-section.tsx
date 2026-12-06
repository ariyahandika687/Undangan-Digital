import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { buttonVariants, Container, SectionHeading } from "@/components/ui";
import { HOW_IT_WORKS_STEPS } from "@/features/landing/data/landing-content";

export function HowItWorksSection() {
  return (
    <section
      id="cara-kerja"
      aria-labelledby="how-it-works-heading"
      className="scroll-mt-20 border-y border-border bg-surface-subtle py-16 sm:py-22"
    >
      <Container>
        <SectionHeading
          id="how-it-works-heading"
          eyebrow="Cara Kerja"
          title="Empat langkah ringkas menuju undangan siap dibagikan."
          description="Alur pemesanan dirancang jelas sejak memilih template hingga tautan undangan aktif untuk tamu Anda."
          action={
            <Link
              href="/templates"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Mulai dari Template
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          }
        />

        <RevealGroup
          className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
          stagger={0.08}
        >
          {HOW_IT_WORKS_STEPS.map((step) => (
            <RevealItem key={step.number}>
              <article className="flex h-full flex-col rounded-lg border border-border bg-surface p-6">
                <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                  <span className="font-serif text-3xl font-medium tracking-tight text-accent">
                    {step.number}
                  </span>
                  <span className="text-[11px] font-medium tracking-[0.18em] text-muted-foreground uppercase">
                    Langkah {Number(step.number)}
                  </span>
                </div>

                <h3 className="mt-5 font-serif text-2xl font-medium tracking-tight text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </article>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  );
}
