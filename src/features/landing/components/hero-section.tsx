import { ArrowRight, Check, Sparkles } from "lucide-react";
import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { Badge, buttonVariants, Container } from "@/components/ui";

import { HeroPreviewCollage } from "./hero-preview-collage";

const HERO_ASSURANCES = [
  "8 Kategori Acara",
  "Kustomisasi Mandiri atau Custom",
  "Responsif Mobile-First",
] as const;

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden border-b border-border bg-background py-14 sm:py-20 lg:py-24"
    >
      {/* Subtle warm radial wash at top — restrained, not loud */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(55%_55%_at_50%_0%,var(--accent-soft),transparent)] opacity-70"
      />

      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Editorial copy column */}
          <div className="lg:col-span-6">
            <Reveal trigger="mount">
              <Badge variant="accent" dot>
                Platform Undangan Digital Premium
              </Badge>
            </Reveal>

            <Reveal trigger="mount" delay={0.08}>
              <h1
                id="hero-heading"
                className="mt-6 font-serif text-4xl leading-[1.06] font-medium tracking-tight text-balance text-foreground sm:text-5xl lg:text-[3.75rem]"
              >
                Undangan digital berkelas untuk{" "}
                <em className="font-normal text-accent">
                  setiap momen istimewa.
                </em>
              </h1>
            </Reveal>

            <Reveal trigger="mount" delay={0.16}>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
                Pilih template editorial yang siap dikustomisasi sendiri, atau
                pesan desain eksklusif bersama tim kami. Lengkap dengan URL
                pribadi, konfirmasi RSVP, dan tampilan rapi di semua perangkat.
              </p>
            </Reveal>

            <Reveal trigger="mount" delay={0.22}>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/templates"
                  className={buttonVariants({
                    variant: "primary",
                    size: "lg",
                  })}
                >
                  Jelajahi Template
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/#cara-kerja"
                  className={buttonVariants({
                    variant: "outline",
                    size: "lg",
                  })}
                >
                  <Sparkles className="size-4 text-accent" aria-hidden="true" />
                  Buat Undangan
                </Link>
              </div>
            </Reveal>

            <Reveal trigger="mount" delay={0.28}>
              <ul className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-border pt-6 text-xs font-medium text-foreground-secondary">
                {HERO_ASSURANCES.map((item) => (
                  <li key={item} className="inline-flex items-center gap-2">
                    <Check
                      className="size-3.5 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          {/* Visual invitation preview column */}
          <div className="lg:col-span-6">
            <HeroPreviewCollage />
          </div>
        </div>
      </Container>
    </section>
  );
}
