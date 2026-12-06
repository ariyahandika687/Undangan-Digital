import {
  ArrowLeft,
  Check,
  ChevronRight,
  Palette,
  Star,
  Type,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Footer, Navbar } from "@/components/layout";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Container,
  SectionHeading,
} from "@/components/ui";
import { TemplateCard } from "@/features/templates/components/template-card";
import { TemplateDetailActions } from "@/features/templates/components/template-detail-actions";
import { formatRupiah } from "@/lib/format";
import {
  getAllTemplateSlugs,
  getRelatedTemplates,
  getTemplateBySlug,
} from "@/services/templates.service";

export function generateStaticParams() {
  return getAllTemplateSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const template = getTemplateBySlug(slug);

  if (!template) {
    return {
      title: "Template Tidak Ditemukan",
    };
  }

  return {
    title: `${template.name} — Template ${template.categoryLabel}`,
    description: template.description,
  };
}

export default async function TemplateDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const template = getTemplateBySlug(slug);

  if (!template) {
    notFound();
  }

  const relatedTemplates = getRelatedTemplates(
    template.slug,
    template.categorySlug,
    3,
  );

  const paletteEntries = [
    { label: "Surface", hex: template.theme.palette.surface },
    { label: "Primary", hex: template.theme.palette.primary },
    { label: "Accent", hex: template.theme.palette.accent },
    { label: "Muted", hex: template.theme.palette.muted },
  ];

  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* Breadcrumb bar */}
        <div className="border-b border-border bg-surface-subtle">
          <Container className="py-4">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
            >
              <Link href="/" className="transition-colors hover:text-foreground">
                Beranda
              </Link>
              <ChevronRight className="size-3.5" aria-hidden="true" />
              <Link
                href="/templates"
                className="transition-colors hover:text-foreground"
              >
                Katalog Template
              </Link>
              <ChevronRight className="size-3.5" aria-hidden="true" />
              <span className="font-medium text-foreground">
                {template.name}
              </span>
            </nav>
          </Container>
        </div>

        {/* Main Detail Section */}
        <section className="py-10 sm:py-16">
          <Container>
            <div className="mb-6">
              <Link
                href="/templates"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Kembali ke Katalog Template
              </Link>
            </div>

            <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
              {/* Left Column: Large Design Preview + Theme Specs */}
              <div className="space-y-6 lg:col-span-6">
                <Card
                  variant="elevated"
                  padding="sm"
                  className="overflow-hidden bg-surface"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md border border-border bg-surface-subtle">
                    <Image
                      src={template.previewImage}
                      alt={template.previewAlt}
                      width={400}
                      height={500}
                      priority
                      className="h-full w-full object-cover"
                    />
                  </div>
                </Card>

                {/* Theme & Color Palette Card */}
                <Card variant="subtle" padding="md">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Palette
                        className="size-4 text-accent"
                        aria-hidden="true"
                      />
                      Tema &amp; Identitas Desain
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Nama Tema
                        </p>
                        <p className="mt-0.5 font-medium text-foreground">
                          {template.theme.name}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Karakter / Suasana
                        </p>
                        <p className="mt-0.5 font-medium text-foreground">
                          {template.theme.mood}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 border-t border-border pt-3 text-xs text-foreground-secondary">
                      <Type
                        className="size-3.5 shrink-0 text-accent"
                        aria-hidden="true"
                      />
                      <span>Tipografi: {template.theme.typographyPair}</span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 pt-1">
                      {paletteEntries.map((color) => (
                        <div key={color.label} className="space-y-1.5">
                          <div
                            className="h-9 w-full rounded-sm border border-border"
                            style={{ backgroundColor: color.hex }}
                          />
                          <p className="text-[11px] font-medium text-foreground">
                            {color.label}
                          </p>
                          <code className="block text-[10px] text-muted-foreground">
                            {color.hex}
                          </code>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column: Info, Pricing, Actions, Features */}
              <div className="space-y-6 lg:sticky lg:top-24 lg:col-span-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="solid">{template.categoryLabel}</Badge>
                    <Badge variant="outline">{template.style}</Badge>
                    {template.isPopular && (
                      <Badge variant="accent">
                        <Star
                          className="size-3 fill-current"
                          aria-hidden="true"
                        />
                        Populer
                      </Badge>
                    )}
                    {template.isFeatured && (
                      <Badge variant="accent" dot>
                        Pilihan Editor
                      </Badge>
                    )}
                  </div>

                  <h1 className="mt-4 font-serif text-4xl leading-tight font-medium tracking-tight text-foreground sm:text-5xl">
                    {template.name}
                  </h1>

                  <p className="mt-4 text-base leading-relaxed text-foreground-secondary">
                    {template.description}
                  </p>
                </div>

                {/* Pricing & Primary CTAs */}
                <Card variant="default" padding="lg" className="space-y-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-4">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        Harga Contoh (Data Demo)
                      </p>
                      <p className="mt-1 font-serif text-3xl font-semibold text-foreground sm:text-4xl">
                        {formatRupiah(template.demoPrice)}
                      </p>
                    </div>
                    <Badge variant="default" size="sm">
                      Sekali Bayar · Ilustrasi Demo
                    </Badge>
                  </div>

                  <TemplateDetailActions template={template} />

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Seluruh teks, jadwal, foto, dan nama tamu dapat disesuaikan
                    melalui alur kustomisasi mandiri. Harga yang tertera bersifat
                    contoh demo sebelum sistem transaksi aktif.
                  </p>
                </Card>

                {/* Included Features */}
                <Card variant="default" padding="lg">
                  <CardHeader>
                    <CardTitle editorial>Fitur yang Termasuk</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3 text-sm text-foreground-secondary">
                      {template.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-3">
                          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                            <Check className="size-3" aria-hidden="true" />
                          </span>
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>
          </Container>
        </section>

        {/* Related Templates Section */}
        <section
          aria-labelledby="related-templates-heading"
          className="border-t border-border bg-surface-subtle py-14 sm:py-20"
        >
          <Container>
            <SectionHeading
              id="related-templates-heading"
              eyebrow="Eksplorasi Lanjutan"
              title="Template lain yang mungkin Anda sukai."
              action={
                <Link
                  href="/templates"
                  className="text-sm font-medium text-accent underline-offset-4 hover:underline"
                >
                  Lihat seluruh katalog →
                </Link>
              }
            />

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedTemplates.map((related) => (
                <TemplateCard key={related.id} template={related} />
              ))}
            </div>
          </Container>
        </section>
      </main>

      <Footer />
    </div>
  );
}
