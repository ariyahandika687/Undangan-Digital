import { ArrowUpRight, Check, PenTool, Sparkles } from "lucide-react";
import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { buttonVariants, Container } from "@/components/ui";
import { CUSTOM_INVITATION_POINTS } from "@/features/landing/data/landing-content";

export function CustomInvitationSection() {
  return (
    <section
      id="custom"
      aria-labelledby="custom-invitation-heading"
      className="scroll-mt-20 py-16 sm:py-22"
    >
      <Container>
        <Reveal>
          <div className="overflow-hidden rounded-xl border border-primary bg-primary text-primary-foreground">
            <div className="grid gap-10 p-7 sm:p-10 lg:grid-cols-12 lg:items-center lg:p-14">
              {/* Left editorial pitch */}
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-pill border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-medium tracking-wide text-[#e5cfa9]">
                  <PenTool className="size-3.5" aria-hidden="true" />
                  <span>Bespoke &amp; Custom Service</span>
                </div>

                <h2
                  id="custom-invitation-heading"
                  className="mt-5 font-serif text-3xl leading-[1.1] font-medium tracking-tight text-balance text-primary-foreground sm:text-4xl lg:text-5xl"
                >
                  Ingin desain eksklusif yang{" "}
                  <em className="font-normal text-[#d8ba88]">
                    dirancang khusus untuk acara Anda?
                  </em>
                </h2>

                <p className="mt-4 max-w-xl text-sm leading-relaxed text-pretty text-primary-foreground/75 sm:text-base">
                  Tim desain dan admin kami siap membantu mewujudkan konsep
                  undangan digital bespoke—mulai dari ilustrasi tematik,
                  tipografi khusus, hingga penyelarasan identitas brand
                  perusahaan.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link
                    href="/custom"
                    className={buttonVariants({ variant: "accent", size: "lg" })}
                  >
                    <Sparkles className="size-4" aria-hidden="true" />
                    Ajukan Desain Custom
                  </Link>
                  <Link
                    href="/templates"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-white/20 px-6 text-sm font-medium text-primary-foreground transition-colors duration-200 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8ba88] focus-visible:ring-offset-2 focus-visible:ring-offset-primary motion-reduce:transition-none"
                  >
                    Bandingkan Template Siap Pakai
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {/* Right structured checklist card */}
              <div className="lg:col-span-5">
                <div className="rounded-lg border border-white/12 bg-white/[0.04] p-6">
                  <p className="text-[11px] font-semibold tracking-[0.2em] text-[#d8ba88] uppercase">
                    Yang Anda Dapatkan
                  </p>
                  <ul className="mt-4 space-y-3.5 text-sm leading-relaxed text-primary-foreground/85">
                    {CUSTOM_INVITATION_POINTS.map((point) => (
                      <li key={point} className="flex items-start gap-3">
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#d8ba88]/15 text-[#d8ba88]">
                          <Check className="size-3" aria-hidden="true" />
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
