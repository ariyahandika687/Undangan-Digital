import {
  Link2,
  MessageSquareHeart,
  Palette,
  SlidersHorizontal,
  Smartphone,
  type LucideIcon,
} from "lucide-react";

import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { Card, Container, SectionHeading } from "@/components/ui";
import {
  WHY_CHOOSE_US_ITEMS,
  type BenefitItem,
} from "@/features/landing/data/landing-content";

const BENEFIT_ICONS: Record<BenefitItem["icon"], LucideIcon> = {
  palette: Palette,
  sliders: SlidersHorizontal,
  smartphone: Smartphone,
  link: Link2,
  "message-square": MessageSquareHeart,
};

export function WhyChooseUsSection() {
  return (
    <section
      id="keunggulan"
      aria-labelledby="why-choose-us-heading"
      className="scroll-mt-20 py-16 sm:py-22"
    >
      <Container>
        <SectionHeading
          id="why-choose-us-heading"
          eyebrow="Mengapa Memilih Kami"
          title="Dirancang dengan standar estetika dan kenyamanan tamu."
          description="Bukan sekadar halaman informasi acara—setiap undangan dibangun agar cepat diakses, mudah dikelola, dan berkesan sejak tautan dibuka."
        />

        <RevealGroup
          className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-6"
          stagger={0.06}
        >
          {WHY_CHOOSE_US_ITEMS.map((item, index) => {
            const Icon = BENEFIT_ICONS[item.icon];
            // Balanced 3 + 2 editorial grid on large screens
            const spanClass = index < 3 ? "lg:col-span-2" : "lg:col-span-3";

            return (
              <RevealItem key={item.id} className={spanClass}>
                <Card variant="default" padding="lg" className="h-full">
                  <span className="flex size-11 items-center justify-center rounded-md border border-accent-border bg-accent-soft text-accent">
                    <Icon className="size-5" strokeWidth={1.6} aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-serif text-2xl font-medium tracking-tight text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </Card>
              </RevealItem>
            );
          })}
        </RevealGroup>
      </Container>
    </section>
  );
}
