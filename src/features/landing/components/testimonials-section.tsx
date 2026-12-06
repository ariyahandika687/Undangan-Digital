import { Quote } from "lucide-react";

import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { Badge, Card, Container, SectionHeading } from "@/components/ui";
import { DEMO_TESTIMONIALS } from "@/features/landing/data/landing-content";

export function TestimonialsSection() {
  return (
    <section
      id="testimoni"
      aria-labelledby="testimonials-heading"
      className="scroll-mt-20 border-y border-border bg-surface-subtle py-16 sm:py-22"
    >
      <Container>
        <SectionHeading
          id="testimonials-heading"
          eyebrow="Ilustrasi Pengalaman"
          title="Kesan yang ingin kami hadirkan di setiap acara."
          description="Kutipan di bawah merupakan konten placeholder demo untuk menggambarkan skenario penggunaan lintas kategori, bukan testimoni transaksi nyata."
          action={
            <Badge variant="outline" dot>
              Konten Demo · Placeholder
            </Badge>
          }
        />

        <RevealGroup
          className="mt-10 grid gap-5 md:grid-cols-3"
          stagger={0.08}
        >
          {DEMO_TESTIMONIALS.map((item) => (
            <RevealItem key={item.id}>
              <Card
                variant="default"
                padding="lg"
                className="flex h-full flex-col justify-between gap-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Quote
                      className="size-5 text-accent/70"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <Badge variant="default" size="sm">
                      Contoh Demo
                    </Badge>
                  </div>
                  <blockquote className="mt-4 font-serif text-xl leading-relaxed text-foreground">
                    “{item.quote}”
                  </blockquote>
                </div>

                <figcaption className="border-t border-border pt-4">
                  <p className="text-sm font-semibold text-foreground">
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.eventLabel}
                  </p>
                </figcaption>
              </Card>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  );
}
