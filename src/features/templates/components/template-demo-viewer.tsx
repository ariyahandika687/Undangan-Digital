"use client";

import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  MailOpen,
  MapPin,
  Monitor,
  RotateCcw,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { Badge, Button, buttonVariants, Input, Textarea } from "@/components/ui";
import { cn } from "@/lib/cn";
import { easeOutExpo } from "@/lib/motion";
import type { DemoTemplate } from "@/types/template";

interface TemplateDemoViewerProps {
  template: DemoTemplate;
}

type ViewportMode = "mobile" | "desktop";

export function TemplateDemoViewer({ template }: TemplateDemoViewerProps) {
  const [viewport, setViewport] = useState<ViewportMode>("mobile");
  const [isOpened, setIsOpened] = useState(false);

  // Local client-only RSVP preview state (explicitly marked as non-persisted demo)
  const [guestName, setGuestName] = useState("");
  const [attendance, setAttendance] = useState<"hadir" | "berhalangan">(
    "hadir",
  );
  const [wishMessage, setWishMessage] = useState("");
  const [rsvpSubmitted, setRsvpSubmitted] = useState(false);

  const sample = template.demoSample;
  const isDarkTheme =
    sample.surfaceHex.toLowerCase() === "#1c1917" ||
    sample.surfaceHex.toLowerCase() === "#241a14";

  const handleRsvpDemoSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!guestName.trim()) return;
    setRsvpSubmitted(true);
  };

  const resetRsvpDemo = () => {
    setGuestName("");
    setWishMessage("");
    setAttendance("hadir");
    setRsvpSubmitted(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-surface-subtle">
      {/* Top Preview Toolbar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href={`/templates/${template.slug}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground-secondary transition-colors hover:border-border-strong hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Kembali ke Detail
            </Link>

            <div className="hidden items-center gap-2 sm:flex">
              <span className="font-serif text-lg font-medium text-foreground">
                {template.name}
              </span>
              <Badge variant="accent" size="sm">
                {template.categoryLabel}
              </Badge>
              <Badge variant="outline" size="sm">
                Pratinjau Demo
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Viewport mode switcher (desktop only) */}
            <div
              role="group"
              aria-label="Mode tampilan pratinjau"
              className="hidden items-center rounded-md border border-border bg-surface p-0.5 md:flex"
            >
              <button
                type="button"
                aria-pressed={viewport === "mobile"}
                onClick={() => setViewport("mobile")}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-xs px-2.5 py-1 text-xs font-medium transition-colors",
                  viewport === "mobile"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Smartphone className="size-3.5" aria-hidden="true" />
                Ponsel
              </button>
              <button
                type="button"
                aria-pressed={viewport === "desktop"}
                onClick={() => setViewport("desktop")}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-xs px-2.5 py-1 text-xs font-medium transition-colors",
                  viewport === "desktop"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Monitor className="size-3.5" aria-hidden="true" />
                Desktop
              </button>
            </div>

            {isOpened && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsOpened(false)}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Ulangi Cover</span>
              </Button>
            )}

            <Link
              href={`/order?template=${template.slug}`}
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              <Sparkles className="size-3.5" aria-hidden="true" />
              Pilih Template
            </Link>
          </div>
        </div>
      </header>

      {/* Main Preview Stage */}
      <main id="main-content" className="flex flex-1 flex-col items-center px-4 py-6 sm:px-6 sm:py-10">
        <div
          className={cn(
            "w-full transition-[max-width] duration-300 motion-reduce:transition-none",
            viewport === "mobile" ? "max-w-[420px]" : "max-w-4xl",
          )}
        >
          {/* Simulated Device Frame */}
          <div className="overflow-hidden rounded-[1.75rem] border border-border-strong bg-surface p-2.5 shadow-md">
            {/* Mock Browser URL Bar */}
            <div className="mb-2.5 flex items-center justify-between gap-2 rounded-pill border border-border bg-surface-subtle px-3.5 py-1.5 text-[11px] text-muted-foreground">
              <div className="flex items-center gap-1.5 truncate">
                <Globe className="size-3.5 shrink-0 text-accent" aria-hidden="true" />
                <span className="truncate font-medium">
                  undangandigital.id/{sample.sampleUrlSlug}?to=Tamu+Undangan
                </span>
              </div>
              <span className="shrink-0 text-[10px] tracking-wider uppercase">
                Demo
              </span>
            </div>

            {/* Interactive Invitation Surface */}
            <div
              className="overflow-hidden rounded-[1.25rem] border border-border/70"
              style={{
                backgroundColor: sample.surfaceHex,
                color: sample.textHex,
              }}
            >
              <AnimatePresence mode="wait">
                {!isOpened ? (
                  <motion.section
                    key="cover"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.3, ease: easeOutExpo }}
                    className="flex min-h-[540px] flex-col items-center justify-center px-6 py-14 text-center sm:px-10"
                  >
                    <div
                      className="mb-6 h-px w-14 opacity-60"
                      style={{ backgroundColor: sample.accentHex }}
                    />
                    <p
                      className="text-[11px] font-semibold tracking-[0.28em] uppercase"
                      style={{ color: sample.accentHex }}
                    >
                      {sample.overline}
                    </p>
                    <h1 className="mt-5 font-serif text-4xl leading-tight font-medium sm:text-5xl">
                      {sample.eventTitle}
                    </h1>
                    <p className="mt-3 max-w-md text-sm leading-relaxed opacity-80">
                      {sample.subtitle}
                    </p>

                    <div
                      className="mt-8 rounded-xl border px-5 py-4 text-xs"
                      style={{
                        borderColor: `${sample.accentHex}44`,
                        backgroundColor: isDarkTheme
                          ? "rgba(255,255,255,0.04)"
                          : "rgba(255,255,255,0.65)",
                      }}
                    >
                      <p className="opacity-70">Kepada Yth.</p>
                      <p className="mt-1 font-serif text-lg font-medium">
                        Bapak / Ibu / Sahabat Undangan
                      </p>
                      <p className="mt-0.5 text-[11px] opacity-65">
                        {sample.dateLabel}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsOpened(true)}
                      className="mt-8 inline-flex cursor-pointer items-center gap-2 rounded-pill px-6 py-3 text-xs font-semibold tracking-[0.18em] uppercase shadow-xs transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      style={{
                        backgroundColor: sample.accentHex,
                        color: "#FFFFFF",
                      }}
                    >
                      <MailOpen className="size-4" aria-hidden="true" />
                      Buka Undangan
                    </button>
                  </motion.section>
                ) : (
                  <motion.div
                    key="content"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35, ease: easeOutExpo }}
                    className="divide-y px-6 py-10 sm:px-10 sm:py-12"
                    style={{ borderColor: `${sample.accentHex}30` }}
                  >
                    {/* Greeting Block */}
                    <section className="pb-9 text-center">
                      <p
                        className="text-[10px] font-semibold tracking-[0.26em] uppercase"
                        style={{ color: sample.accentHex }}
                      >
                        {sample.overline}
                      </p>
                      <h1 className="mt-3 font-serif text-4xl font-medium sm:text-5xl">
                        {sample.eventTitle}
                      </h1>
                      <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed opacity-85">
                        {sample.greetingNote}
                      </p>
                    </section>

                    {/* Schedule & Venue Block */}
                    <section
                      className="py-9"
                      style={{ borderColor: `${sample.accentHex}30` }}
                    >
                      <p
                        className="text-center text-[10px] font-semibold tracking-[0.24em] uppercase"
                        style={{ color: sample.accentHex }}
                      >
                        Waktu &amp; Lokasi Acara
                      </p>

                      <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        {sample.agenda.map((slot) => (
                          <div
                            key={slot.label}
                            className="rounded-lg border p-4 text-center"
                            style={{
                              borderColor: `${sample.accentHex}38`,
                              backgroundColor: isDarkTheme
                                ? "rgba(255,255,255,0.03)"
                                : "rgba(255,255,255,0.65)",
                            }}
                          >
                            <p
                              className="text-xs font-semibold tracking-wider uppercase"
                              style={{ color: sample.accentHex }}
                            >
                              {slot.label}
                            </p>
                            <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium">
                              <Clock className="size-3.5" aria-hidden="true" />
                              {slot.time}
                            </p>
                          </div>
                        ))}
                      </div>

                      <div
                        className="mt-4 flex flex-col items-center gap-1.5 rounded-lg border p-4 text-center text-sm"
                        style={{
                          borderColor: `${sample.accentHex}38`,
                          backgroundColor: isDarkTheme
                            ? "rgba(255,255,255,0.03)"
                            : "rgba(255,255,255,0.65)",
                        }}
                      >
                        <p className="inline-flex items-center gap-1.5 font-medium">
                          <Calendar
                            className="size-4"
                            style={{ color: sample.accentHex }}
                            aria-hidden="true"
                          />
                          {sample.dateLabel} · {sample.timeLabel}
                        </p>
                        <p className="inline-flex items-center gap-1.5 opacity-80">
                          <MapPin className="size-4" aria-hidden="true" />
                          {sample.venueLabel}
                        </p>
                      </div>
                    </section>

                    {/* Local RSVP Simulation */}
                    <section
                      className="pt-9"
                      style={{ borderColor: `${sample.accentHex}30` }}
                    >
                      <div className="mx-auto max-w-md rounded-xl border border-border bg-background p-5 text-left text-foreground">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="font-serif text-2xl font-medium text-foreground">
                            Konfirmasi Kehadiran
                          </h2>
                          <Badge variant="outline" size="sm">
                            Simulasi Demo
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Coba pengalaman formulir RSVP di sini. Data hanya
                          disimulasikan di browser dan tidak disimpan ke server.
                        </p>

                        {rsvpSubmitted ? (
                          <div className="mt-4 rounded-lg border border-success-border bg-success-soft p-4 text-sm text-success">
                            <div className="flex items-start gap-2.5">
                              <CheckCircle2
                                className="mt-0.5 size-4 shrink-0"
                                aria-hidden="true"
                              />
                              <div>
                                <p className="font-semibold">
                                  Terima kasih, {guestName}!
                                </p>
                                <p className="mt-1 text-xs leading-relaxed">
                                  Status simulasi:{" "}
                                  <strong>
                                    {attendance === "hadir"
                                      ? "InsyaAllah / Akan Hadir"
                                      : "Berhalangan Hadir"}
                                  </strong>
                                  {wishMessage.trim()
                                    ? ` · Ucapan: “${wishMessage.trim()}”`
                                    : ""}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              className="mt-3"
                              onClick={resetRsvpDemo}
                            >
                              Coba Isi Ulang
                            </Button>
                          </div>
                        ) : (
                          <form
                            onSubmit={handleRsvpDemoSubmit}
                            className="mt-4 space-y-3.5"
                          >
                            <Input
                              label="Nama Tamu"
                              placeholder="Masukkan nama Anda"
                              value={guestName}
                              onChange={(event) =>
                                setGuestName(event.target.value)
                              }
                              required
                            />

                            <fieldset>
                              <legend className="mb-1.5 text-sm font-medium text-foreground">
                                Kehadiran
                              </legend>
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => setAttendance("hadir")}
                                  className={cn(
                                    "cursor-pointer rounded-md border px-3 py-2 text-xs font-medium transition-colors",
                                    attendance === "hadir"
                                      ? "border-primary bg-primary text-primary-foreground"
                                      : "border-input bg-surface text-foreground-secondary hover:border-border-strong",
                                  )}
                                >
                                  Akan Hadir
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAttendance("berhalangan")}
                                  className={cn(
                                    "cursor-pointer rounded-md border px-3 py-2 text-xs font-medium transition-colors",
                                    attendance === "berhalangan"
                                      ? "border-primary bg-primary text-primary-foreground"
                                      : "border-input bg-surface text-foreground-secondary hover:border-border-strong",
                                  )}
                                >
                                  Berhalangan
                                </button>
                              </div>
                            </fieldset>

                            <Textarea
                              label="Ucapan & Doa (Opsional)"
                              placeholder="Tulis ucapan singkat..."
                              rows={2}
                              value={wishMessage}
                              onChange={(event) =>
                                setWishMessage(event.target.value)
                              }
                            />

                            <Button
                              type="submit"
                              variant="primary"
                              size="sm"
                              fullWidth
                            >
                              Kirim Simulasi RSVP
                            </Button>
                          </form>
                        )}
                      </div>
                    </section>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-muted-foreground">
          Pratinjau interaktif template <strong>{template.name}</strong> ·
          Konten acara bersifat contoh demo.
        </p>
      </main>
    </div>
  );
}
