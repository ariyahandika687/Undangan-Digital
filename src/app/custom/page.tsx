import { ArrowRight, Check, ChevronRight, PenTool } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Footer, Navbar } from "@/components/layout";
import {
  Badge,
  buttonVariants,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Container,
  SectionHeading,
} from "@/components/ui";
import { CUSTOM_INVITATION_POINTS } from "@/features/landing/data/landing-content";
import { CustomRequestForm } from "@/features/orders/components/custom-request-form";

export const metadata: Metadata = {
  title: "Permintaan Desain Custom",
  description:
    "Ajukan desain undangan digital eksklusif yang dirancang khusus sesuai tema acara atau identitas brand Anda.",
};

const CUSTOM_FLOW_STEPS = [
  {
    step: "01",
    title: "Kirim Brief Konsep",
    detail: "Sampaikan kategori acara, warna, gaya, dan referensi visual Anda.",
  },
  {
    step: "02",
    title: "Konsultasi & Estimasi",
    detail: "Tim admin & desainer menyusun ruang lingkup, estimasi biaya, dan lini masa.",
  },
  {
    step: "03",
    title: "Perancangan & Revisi",
    detail: "Pratinjau desain eksklusif dibuat dan disempurnakan sebelum tayang.",
  },
] as const;

export default function CustomInvitationPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* Header Band */}
        <section className="border-b border-border bg-surface-subtle py-10 sm:py-14">
          <Container>
            <nav
              aria-label="Breadcrumb"
              className="mb-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
            >
              <Link href="/" className="transition-colors hover:text-foreground">
                Beranda
              </Link>
              <ChevronRight className="size-3.5" aria-hidden="true" />
              <span className="font-medium text-foreground">
                Permintaan Desain Custom
              </span>
            </nav>

            <SectionHeading
              as="h1"
              size="md"
              eyebrow="Bespoke Design Service"
              title="Wujudkan undangan digital eksklusif sesuai visi Anda."
              description="Dirancang dari awal bersama tim desain dan admin kami untuk pernikahan berkonsep khusus, acara keluarga istimewa, maupun gala perusahaan."
              action={
                <Badge variant="accent" dot>
                  Simulasi Brief · Pratinjau Frontend
                </Badge>
              }
            />
          </Container>
        </section>

        {/* Main Content Grid */}
        <section className="py-10 sm:py-16">
          <Container>
            <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
              {/* Left: Custom Request Form */}
              <div className="lg:col-span-8">
                <CustomRequestForm />
              </div>

              {/* Right: Editorial Guidance Sidebar */}
              <aside
                aria-label="Informasi layanan desain custom"
                className="space-y-5 lg:sticky lg:top-24 lg:col-span-4"
              >
                <Card variant="elevated" padding="lg">
                  <CardHeader>
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-accent uppercase">
                      <PenTool className="size-3.5" aria-hidden="true" />
                      <span>Tahapan Layanan Custom</span>
                    </div>
                    <CardTitle editorial className="mt-1">
                      Bagaimana Prosesnya?
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {CUSTOM_FLOW_STEPS.map((item) => (
                      <div
                        key={item.step}
                        className="flex items-start gap-3 border-b border-border pb-3.5 last:border-b-0 last:pb-0"
                      >
                        <span className="font-serif text-xl font-medium text-accent">
                          {item.step}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                            {item.detail}
                          </p>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card variant="subtle" padding="lg">
                  <CardHeader>
                    <CardTitle className="text-sm">
                      Keunggulan Layanan Custom
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2.5 text-xs leading-relaxed text-foreground-secondary">
                      {CUSTOM_INVITATION_POINTS.map((point) => (
                        <li key={point} className="flex items-start gap-2.5">
                          <Check
                            className="mt-0.5 size-3.5 shrink-0 text-accent"
                            aria-hidden="true"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-5 border-t border-border pt-4">
                      <Link
                        href="/templates"
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                          fullWidth: true,
                        })}
                      >
                        Lihat Template Siap Pakai
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </aside>
            </div>
          </Container>
        </section>
      </main>

      <Footer />
    </div>
  );
}
