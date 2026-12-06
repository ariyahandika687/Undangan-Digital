import { CheckCircle2, Globe } from "lucide-react";
import Image from "next/image";

import { Reveal } from "@/components/motion/reveal";
import { Badge } from "@/components/ui";

/**
 * Editorial layered preview collage showcasing three distinct invitation
 * styles (Wedding, Botanical, Corporate) in a calm, luxury composition.
 */
export function HeroPreviewCollage() {
  return (
    <Reveal trigger="mount" delay={0.18} className="relative mx-auto w-full max-w-[540px]">
      <div className="relative flex items-center justify-center py-4 sm:py-6">
        {/* Left secondary card (Botanical Wedding) */}
        <div
          aria-hidden="true"
          className="hidden w-[42%] -translate-x-4 translate-y-6 -rotate-3 rounded-xl border border-border bg-surface p-2 shadow-sm transition-transform duration-500 hover:-rotate-1 motion-reduce:transition-none sm:block"
        >
          <div className="overflow-hidden rounded-lg border border-border/70">
            <Image
              src="/images/templates/jardin-botanical.svg"
              alt=""
              width={400}
              height={500}
              className="h-auto w-full object-cover"
            />
          </div>
          <div className="mt-2 flex items-center justify-between px-1 pb-0.5">
            <span className="font-serif text-sm font-medium text-foreground">
              Jardin Botanical
            </span>
            <span className="text-[10px] tracking-wider text-muted-foreground uppercase">
              Wedding
            </span>
          </div>
        </div>

        {/* Center primary mobile device showcase (Atelier Ivory) */}
        <div className="relative z-10 w-[82%] max-w-[272px] rounded-[2rem] border border-border-strong bg-surface p-2.5 shadow-md sm:w-[52%] sm:max-w-[280px]">
          {/* Minimal browser URL bar */}
          <div className="mb-2 flex items-center justify-center gap-1.5 rounded-pill border border-border bg-surface-subtle px-3 py-1 text-[10px] text-muted-foreground">
            <Globe className="size-3 text-accent" aria-hidden="true" />
            <span className="truncate font-medium">
              undangandigital.id/raka-nabila
            </span>
          </div>

          <div className="overflow-hidden rounded-[1.35rem] border border-border">
            <Image
              src="/images/templates/atelier-ivory.svg"
              alt="Pratinjau undangan digital pernikahan Atelier Ivory untuk Raka dan Nabila"
              width={400}
              height={500}
              priority
              className="h-auto w-full object-cover"
            />
          </div>

          {/* Subtle interactive feature pill below mockup */}
          <div className="mt-2.5 flex items-center justify-between rounded-xl bg-surface-subtle px-3 py-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
              <CheckCircle2
                className="size-3.5 text-success"
                aria-hidden="true"
              />
              <span>RSVP &amp; Peta Aktif</span>
            </div>
            <Badge size="sm" variant="accent">
              Pratinjau
            </Badge>
          </div>
        </div>

        {/* Right secondary card (Corporate Summit) */}
        <div
          aria-hidden="true"
          className="hidden w-[42%] translate-x-4 -translate-y-4 rotate-3 rounded-xl border border-border bg-surface p-2 shadow-sm transition-transform duration-500 hover:rotate-1 motion-reduce:transition-none sm:block"
        >
          <div className="overflow-hidden rounded-lg border border-border/70">
            <Image
              src="/images/templates/monolith-summit.svg"
              alt=""
              width={400}
              height={500}
              className="h-auto w-full object-cover"
            />
          </div>
          <div className="mt-2 flex items-center justify-between px-1 pb-0.5">
            <span className="font-serif text-sm font-medium text-foreground">
              Monolith Summit
            </span>
            <span className="text-[10px] tracking-wider text-muted-foreground uppercase">
              Corporate
            </span>
          </div>
        </div>
      </div>

      {/* Caption clarifying preview nature */}
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Pratinjau koleksi demo · Wedding, Aqiqah, Birthday hingga Corporate
        Event
      </p>
    </Reveal>
  );
}
