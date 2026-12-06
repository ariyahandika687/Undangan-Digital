"use client";

import {
  Calendar,
  Check,
  Clock,
  Eye,
  Globe,
  Info,
  MapPin,
  Sparkles,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useId } from "react";

import { Badge, Button, buttonVariants } from "@/components/ui";
import { formatRupiah } from "@/lib/format";
import { easeOutExpo } from "@/lib/motion";
import type { DemoTemplate } from "@/types/template";

export type TemplateModalMode = "demo" | "select";

interface TemplatePreviewModalProps {
  template: DemoTemplate | null;
  mode: TemplateModalMode;
  onModeChange: (mode: TemplateModalMode) => void;
  onClose: () => void;
}

export function TemplatePreviewModal({
  template,
  mode,
  onModeChange,
  onClose,
}: TemplatePreviewModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!template) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [template, onClose]);

  return (
    <AnimatePresence>
      {template && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-[2px] sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: easeOutExpo }}
            onClick={(event) => event.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-border bg-background shadow-md"
          >
            {/* Header bar */}
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-border bg-background px-5 py-4 sm:px-7">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="accent" size="sm">
                  {template.categoryLabel}
                </Badge>
                <Badge variant="outline" size="sm">
                  {mode === "demo" ? "Pratinjau Demo" : "Ringkasan Pilihan"}
                </Badge>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Tutup jendela pratinjau"
                onClick={onClose}
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>

            {mode === "demo" ? (
              <div className="grid gap-6 p-5 sm:grid-cols-12 sm:p-7">
                {/* Interactive simulated mobile invitation */}
                <div className="sm:col-span-6">
                  <div className="rounded-2xl border border-border-strong bg-surface p-2.5 shadow-sm">
                    <div className="mb-2 flex items-center justify-center gap-1.5 rounded-pill border border-border bg-surface-subtle px-3 py-1 text-[10px] text-muted-foreground">
                      <Globe
                        className="size-3 text-accent"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        undangandigital.id/{template.demoSample.sampleUrlSlug}
                      </span>
                    </div>

                    <div
                      className="flex flex-col items-center rounded-xl border border-border/70 px-5 py-8 text-center"
                      style={{
                        backgroundColor: template.demoSample.surfaceHex,
                        color: template.demoSample.textHex,
                      }}
                    >
                      <p
                        className="text-[10px] font-semibold tracking-[0.25em] uppercase"
                        style={{ color: template.demoSample.accentHex }}
                      >
                        {template.demoSample.overline}
                      </p>
                      <p className="mt-4 font-serif text-3xl leading-tight font-medium">
                        {template.demoSample.eventTitle}
                      </p>
                      <p className="mt-2.5 max-w-xs text-xs leading-relaxed opacity-80">
                        {template.demoSample.subtitle}
                      </p>

                      <div
                        className="my-5 h-px w-16 opacity-40"
                        style={{
                          backgroundColor: template.demoSample.accentHex,
                        }}
                      />

                      <div className="space-y-1.5 text-xs">
                        <p className="inline-flex items-center justify-center gap-1.5 font-medium">
                          <Calendar
                            className="size-3.5"
                            style={{ color: template.demoSample.accentHex }}
                            aria-hidden="true"
                          />
                          <span>{template.demoSample.dateLabel}</span>
                        </p>
                        <p className="flex items-center justify-center gap-1.5 opacity-80">
                          <Clock className="size-3.5" aria-hidden="true" />
                          <span>{template.demoSample.timeLabel}</span>
                        </p>
                        <p className="flex items-center justify-center gap-1.5 opacity-80">
                          <MapPin className="size-3.5" aria-hidden="true" />
                          <span>{template.demoSample.venueLabel}</span>
                        </p>
                      </div>

                      <span
                        className="mt-6 inline-flex items-center rounded-pill px-4 py-1.5 text-[11px] font-medium tracking-wider uppercase"
                        style={{
                          backgroundColor: template.demoSample.accentHex,
                          color: "#FFFFFF",
                        }}
                      >
                        RSVP &amp; Peta Lokasi (Contoh)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Details & actions */}
                <div className="flex flex-col justify-between gap-6 sm:col-span-6">
                  <div>
                    <h3
                      id={titleId}
                      className="font-serif text-3xl font-medium tracking-tight text-foreground"
                    >
                      {template.name}
                    </h3>
                    <p className="mt-1 text-xs font-medium tracking-wider text-accent uppercase">
                      Gaya {template.style}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {template.tagline}
                    </p>

                    <div className="mt-5 rounded-lg border border-border bg-surface-subtle p-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs text-muted-foreground">
                          Estimasi Harga (Data Demo)
                        </span>
                        <Badge variant="default" size="sm">
                          Demo
                        </Badge>
                      </div>
                      <p className="mt-1 font-serif text-2xl font-semibold text-foreground">
                        {formatRupiah(template.demoPrice)}
                      </p>
                    </div>

                    <div className="mt-5">
                      <p className="text-xs font-semibold tracking-wider text-foreground uppercase">
                        Termasuk dalam Template
                      </p>
                      <ul className="mt-3 space-y-2 text-sm text-foreground-secondary">
                        {template.features.map((feature) => (
                          <li
                            key={feature}
                            className="flex items-start gap-2.5"
                          >
                            <Check
                              className="mt-0.5 size-4 shrink-0 text-accent"
                              aria-hidden="true"
                            />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5 border-t border-border pt-4 sm:flex-row">
                    <Link
                      href={`/order?template=${template.slug}`}
                      onClick={onClose}
                      className={buttonVariants({
                        variant: "primary",
                        size: "md",
                        fullWidth: true,
                      })}
                    >
                      Pilih Template Ini
                    </Link>
                    <Link
                      href={`/templates/${template.slug}/demo`}
                      onClick={onClose}
                      className={buttonVariants({
                        variant: "outline",
                        size: "md",
                      })}
                    >
                      Demo Penuh
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-5 sm:p-7">
                <h3
                  id={titleId}
                  className="font-serif text-3xl font-medium tracking-tight text-foreground"
                >
                  Template Terpilih: {template.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Anda memilih template kategori{" "}
                  <strong className="font-medium text-foreground">
                    {template.categoryLabel}
                  </strong>{" "}
                  dengan estimasi harga demo{" "}
                  <strong className="font-medium text-foreground">
                    {formatRupiah(template.demoPrice)}
                  </strong>
                  .
                </p>

                <div className="mt-5 flex items-start gap-3 rounded-lg border border-accent-border bg-accent-soft/60 p-4 text-sm text-foreground-secondary">
                  <Info
                    className="mt-0.5 size-4 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-foreground">
                      Alur Pemesanan &amp; Editor Belum Diaktifkan
                    </p>
                    <p className="mt-1 leading-relaxed">
                      Saat ini Anda berada di tahap pratinjau Public Website.
                      Pendaftaran akun pelanggan, pengisian konten undangan di
                      Customer Dashboard, dan pembayaran akan dibangun pada
                      tahap pengembangan berikutnya.
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onModeChange("demo")}
                  >
                    <Eye className="size-4" aria-hidden="true" />
                    Kembali ke Pratinjau Demo
                  </Button>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      href="/#custom"
                      onClick={onClose}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      <Sparkles className="size-3.5" aria-hidden="true" />
                      Lihat Opsi Custom
                    </Link>
                    <Button variant="primary" size="sm" onClick={onClose}>
                      Mengerti
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
