import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { Badge, buttonVariants, Container } from "@/components/ui";

export function FinalCtaSection() {
  return (
    <section
      id="mulai"
      aria-labelledby="final-cta-heading"
      className="scroll-mt-20 border-t border-border bg-background py-16 sm:py-22"
    >
      <Container size="md">
        <Reveal>
          <div className="rounded-xl border border-accent-border bg-surface px-6 py-12 text-center shadow-xs sm:px-12 sm:py-16">
            <Badge variant="accent" dot>
              Siap Memulai
            </Badge>

            <h2
              id="final-cta-heading"
              className="mx-auto mt-5 max-w-2xl font-serif text-3xl leading-[1.1] font-medium tracking-tight text-balance text-foreground sm:text-5xl"
            >
              Wujudkan undangan digital yang{" "}
              <em className="font-normal text-accent">
                pantas menyimpan cerita Anda.
              </em>
            </h2>

            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-pretty text-muted-foreground sm:text-base">
              Mulai dari koleksi template editorial yang siap dikustomisasi,
              atau diskusikan kebutuhan desain eksklusif bersama tim kami.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/templates"
                className={buttonVariants({ variant: "primary", size: "lg" })}
              >
                Jelajahi Template
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/custom"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                <Sparkles className="size-4 text-accent" aria-hidden="true" />
                Ajukan Desain Custom
              </Link>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
