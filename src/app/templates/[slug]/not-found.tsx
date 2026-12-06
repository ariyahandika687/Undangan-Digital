import { ArrowLeft, SearchX } from "lucide-react";
import Link from "next/link";

import { Footer, Navbar } from "@/components/layout";
import { buttonVariants, Card, Container } from "@/components/ui";

export default function TemplateNotFoundPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <Navbar />

      <main
        id="main-content"
        className="flex flex-1 items-center justify-center py-16"
      >
        <Container size="sm">
          <Card
            variant="default"
            padding="lg"
            className="flex flex-col items-center py-12 text-center"
          >
            <span className="flex size-12 items-center justify-center rounded-full border border-accent-border bg-accent-soft text-accent">
              <SearchX className="size-5" aria-hidden="true" />
            </span>
            <h1 className="mt-5 font-serif text-3xl font-medium text-foreground sm:text-4xl">
              Template tidak ditemukan.
            </h1>
            <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground">
              Tautan template yang Anda buka tidak tersedia di katalog demo saat
              ini. Silakan kembali ke katalog untuk menjelajahi seluruh koleksi.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/templates"
                className={buttonVariants({ variant: "primary", size: "md" })}
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                Kembali ke Katalog
              </Link>
              <Link
                href="/"
                className={buttonVariants({ variant: "outline", size: "md" })}
              >
                Ke Beranda
              </Link>
            </div>
          </Card>
        </Container>
      </main>

      <Footer />
    </div>
  );
}
