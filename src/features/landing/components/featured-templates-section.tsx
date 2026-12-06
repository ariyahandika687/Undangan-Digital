import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { buttonVariants, Container, SectionHeading } from "@/components/ui";
import {
  getFeaturedTemplates,
  getTemplates,
} from "@/services/templates.service";

import { TemplateShowcase } from "./template-showcase";

export function FeaturedTemplatesSection() {
  const featuredTemplates = getFeaturedTemplates();
  const totalCount = getTemplates().length;

  return (
    <section
      id="template"
      aria-labelledby="templates-heading"
      className="scroll-mt-20 border-y border-border bg-surface-subtle py-16 sm:py-22"
    >
      <Container>
        <SectionHeading
          id="templates-heading"
          eyebrow="Koleksi Template Pilihan"
          title="Desain terkurasi, siap dipersonalisasi."
          description="Pratinjau enam karakter desain unggulan dari berbagai kategori acara. Seluruh harga dan nama acara pada kartu merupakan data demo ilustratif."
          action={
            <Link
              href="/templates"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Lihat Semua ({totalCount})
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          }
        />

        <TemplateShowcase templates={featuredTemplates} />
      </Container>
    </section>
  );
}
