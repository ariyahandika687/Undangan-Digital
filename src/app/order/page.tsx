import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Footer, Navbar } from "@/components/layout";
import { Badge, Container, SectionHeading } from "@/components/ui";
import { OrderFlowSkeleton } from "@/features/orders/components/order-flow-skeleton";
import { TemplateOrderFlow } from "@/features/orders/components/template-order-flow";
import { getServicePackages } from "@/services/orders.service";
import { getTemplates } from "@/services/templates.service";

export const metadata: Metadata = {
  title: "Pemesanan Template",
  description:
    "Lengkapi detail kontak, pilih paket layanan, dan tinjau ringkasan pemesanan undangan digital Anda.",
};

export default function OrderPage() {
  const templates = getTemplates();
  const packages = getServicePackages();

  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* Breadcrumb & Header */}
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
              <Link
                href="/templates"
                className="transition-colors hover:text-foreground"
              >
                Katalog Template
              </Link>
              <ChevronRight className="size-3.5" aria-hidden="true" />
              <span className="font-medium text-foreground">
                Pemesanan Template
              </span>
            </nav>

            <SectionHeading
              as="h1"
              size="md"
              eyebrow="Alur Pemesanan"
              title="Pesan template undangan digital Anda."
              description="Ikuti tiga langkah ringkas untuk melengkapi informasi pemesan, memilih paket layanan, dan meninjau ringkasan pesanan."
              action={
                <Badge variant="outline" dot>
                  Simulasi Pemesanan · Non-Transaksi
                </Badge>
              }
            />
          </Container>
        </section>

        <section className="py-10 sm:py-14">
          <Container>
            <Suspense fallback={<OrderFlowSkeleton />}>
              <TemplateOrderFlow templates={templates} packages={packages} />
            </Suspense>
          </Container>
        </section>
      </main>

      <Footer />
    </div>
  );
}
