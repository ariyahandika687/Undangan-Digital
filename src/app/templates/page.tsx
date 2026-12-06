import { Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Footer, Navbar } from "@/components/layout";
import {
  Badge,
  buttonVariants,
  Card,
  Container,
  SectionHeading,
} from "@/components/ui";
import { CatalogBrowser } from "@/features/templates/components/catalog-browser";
import { CatalogSkeleton } from "@/features/templates/components/catalog-skeleton";
import { getTemplates } from "@/services/templates.service";

export const metadata: Metadata = {
  title: "Katalog Template",
  description:
    "Jelajahi koleksi template undangan digital untuk Wedding, Birthday, Aqiqah, Khitanan, Graduation, Anniversary, Gathering, dan Corporate Event.",
};

export default function TemplatesCatalogPage() {
  const templates = getTemplates();

  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* Editorial Catalog Header */}
        <section className="border-b border-border bg-surface-subtle py-12 sm:py-16">
          <Container>
            <SectionHeading
              as="h1"
              size="lg"
              eyebrow="Katalog Template"
              title="Temukan desain yang selaras dengan nuansa acara Anda."
              description="Filter berdasarkan kategori acara, cari nama desain, sesuaikan rentang harga, dan coba pratinjau langsung sebelum menentukan pilihan."
              action={
                <Badge variant="accent" dot>
                  {templates.length} Template · Data Demo
                </Badge>
              }
            />
          </Container>
        </section>

        {/* Interactive Catalog Browser wrapped in Suspense for searchParams compatibility */}
        <section className="py-12 sm:py-16">
          <Container>
            <Suspense fallback={<CatalogSkeleton />}>
              <CatalogBrowser templates={templates} />
            </Suspense>

            {/* Subtle Custom Invitation callout */}
            <Card
              variant="subtle"
              padding="lg"
              className="mt-14 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center"
            >
              <div className="max-w-xl">
                <p className="text-[11px] font-semibold tracking-[0.2em] text-accent uppercase">
                  Butuh Konsep Eksklusif?
                </p>
                <h2 className="mt-2 font-serif text-2xl font-medium text-foreground sm:text-3xl">
                  Belum menemukan desain yang tepat di katalog?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  Ajukan desain undangan custom bersama tim admin dan desainer
                  kami sesuai palet warna, tipografi, atau identitas acara Anda.
                </p>
              </div>
              <Link
                href="/custom"
                className={buttonVariants({
                  variant: "primary",
                  size: "md",
                  className: "shrink-0",
                })}
              >
                <Sparkles className="size-4" aria-hidden="true" />
                Ajukan Desain Custom
              </Link>
            </Card>
          </Container>
        </section>
      </main>

      <Footer />
    </div>
  );
}
