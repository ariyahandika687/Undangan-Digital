"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Mail,
  Phone,
  Sparkles,
  User,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId, useMemo, useState, type FormEvent } from "react";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Textarea,
} from "@/components/ui";
import {
  hasFieldErrors,
  validateFullTemplateOrder,
  validateOrderContactStep,
  validateOrderPackageStep,
} from "@/features/orders/lib/order-validation";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { easeOutExpo } from "@/lib/motion";
import {
  calculateEstimatedDemoTotal,
  submitTemplateOrderDraft,
} from "@/services/orders.service";
import type {
  FieldErrors,
  ServicePackage,
  TemplateOrderFormValues,
  TemplateOrderReceipt,
} from "@/types/order";
import type { DemoTemplate } from "@/types/template";

import { OrderConfirmation } from "./order-confirmation";
import { OrderStepper } from "./order-stepper";
import { OrderSummaryCard } from "./order-summary-card";

interface TemplateOrderFlowProps {
  templates: readonly DemoTemplate[];
  packages: readonly ServicePackage[];
}

export function TemplateOrderFlow({
  templates,
  packages,
}: TemplateOrderFlowProps) {
  const searchParams = useSearchParams();
  const requestedSlug = searchParams.get("template") ?? "";

  const matchedInitialTemplate = useMemo(
    () => templates.find((item) => item.slug === requestedSlug),
    [templates, requestedSlug],
  );

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [values, setValues] = useState<TemplateOrderFormValues>({
    templateSlug: matchedInitialTemplate?.slug ?? "",
    customerName: "",
    whatsapp: "",
    email: "",
    eventTitle: "",
    eventDate: "",
    packageId: "signature",
    notes: "",
    agreedToTerms: false,
  });
  const [errors, setErrors] = useState<FieldErrors<TemplateOrderFormValues>>(
    {},
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<TemplateOrderReceipt | null>(null);

  const templateSelectId = useId();
  const agreementId = useId();

  const selectedTemplate = useMemo(
    () => templates.find((item) => item.slug === values.templateSlug),
    [templates, values.templateSlug],
  );

  const selectedPackage = useMemo(
    () => packages.find((item) => item.id === values.packageId),
    [packages, values.packageId],
  );

  const updateField = <K extends keyof TemplateOrderFormValues>(
    field: K,
    nextValue: TemplateOrderFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleNextFromStep1 = () => {
    const stepErrors = validateOrderContactStep(values);
    if (hasFieldErrors(stepErrors)) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep(2);
    scrollToTop();
  };

  const handleNextFromStep2 = () => {
    const stepErrors = validateOrderPackageStep(values);
    if (hasFieldErrors(stepErrors)) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep(3);
    scrollToTop();
  };

  const handleSubmitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const allErrors = validateFullTemplateOrder(values);

    if (hasFieldErrors(allErrors) || !selectedTemplate || !selectedPackage) {
      setErrors(allErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const estimatedTotal = calculateEstimatedDemoTotal(
        selectedTemplate.demoPrice,
        selectedPackage.id,
      );

      const createdReceipt = await submitTemplateOrderDraft({
        templateId: selectedTemplate.id,
        templateSlug: selectedTemplate.slug,
        templateName: selectedTemplate.name,
        categoryLabel: selectedTemplate.categoryLabel,
        baseDemoPrice: selectedTemplate.demoPrice,
        packageId: selectedPackage.id,
        packageName: selectedPackage.name,
        packageAdditionalPrice: selectedPackage.additionalPrice,
        estimatedTotalDemoPrice: estimatedTotal,
        customerName: values.customerName.trim(),
        whatsapp: values.whatsapp.trim(),
        email: values.email.trim() || undefined,
        eventTitle: values.eventTitle.trim(),
        eventDate: values.eventDate || undefined,
        notes: values.notes.trim() || undefined,
        agreedToTerms: true,
      });

      setReceipt(createdReceipt);
      setStep(4);
      scrollToTop();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetFlow = () => {
    setReceipt(null);
    setErrors({});
    setValues((prev) => ({
      ...prev,
      customerName: "",
      whatsapp: "",
      email: "",
      eventTitle: "",
      eventDate: "",
      notes: "",
      agreedToTerms: false,
    }));
    setStep(1);
    scrollToTop();
  };

  return (
    <div className="space-y-8">
      {/* Progress indicator */}
      <Card variant="default" padding="md">
        <OrderStepper
          currentStep={step}
          onStepClick={(target) => {
            setErrors({});
            setStep(target);
          }}
        />
      </Card>

      {step === 4 && receipt ? (
        <OrderConfirmation receipt={receipt} onStartNew={handleResetFlow} />
      ) : (
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Main Multi-step Form Column */}
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: easeOutExpo }}
                >
                  <Card variant="default" padding="lg">
                    <CardHeader>
                      <Badge variant="accent" size="sm" className="w-fit">
                        Langkah 1 dari 3
                      </Badge>
                      <CardTitle editorial className="mt-2 text-3xl">
                        Template Dipilih &amp; Data Pemesan
                      </CardTitle>
                      <CardDescription>
                        Pastikan template pilihan Anda sudah tepat, lalu isi
                        informasi kontak dan nama acara.
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="mt-6 space-y-6">
                      {/* Template display or selector if none pre-selected */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor={templateSelectId}
                            className="text-sm font-medium text-foreground"
                          >
                            Template Undangan
                            <span className="ml-0.5 text-accent" aria-hidden="true">
                              *
                            </span>
                          </label>
                          <Link
                            href="/templates"
                            className="text-xs font-medium text-accent underline-offset-4 hover:underline"
                          >
                            Jelajahi Katalog →
                          </Link>
                        </div>

                        {requestedSlug && !matchedInitialTemplate && !selectedTemplate && (
                          <p
                            role="alert"
                            className="flex items-center gap-2 rounded-md border border-warning-border bg-warning-soft px-3.5 py-2.5 text-xs text-warning"
                          >
                            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                            <span>
                              Template dengan tautan “{requestedSlug}” tidak
                              ditemukan. Silakan pilih template dari daftar di
                              bawah.
                            </span>
                          </p>
                        )}

                        <select
                          id={templateSelectId}
                          value={values.templateSlug}
                          onChange={(event) =>
                            updateField("templateSlug", event.target.value)
                          }
                          aria-invalid={errors.templateSlug ? true : undefined}
                          className={cn(
                            "h-11 w-full cursor-pointer rounded-md border bg-surface px-3.5 text-sm text-foreground shadow-xs transition-[border-color,box-shadow] focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25",
                            errors.templateSlug
                              ? "border-destructive"
                              : "border-input hover:border-border-strong",
                          )}
                        >
                          <option value="">— Pilih template undangan —</option>
                          {templates.map((item) => (
                            <option key={item.id} value={item.slug}>
                              {item.name} · {item.categoryLabel} (
                              {formatRupiah(item.demoPrice)} — demo)
                            </option>
                          ))}
                        </select>

                        {errors.templateSlug && (
                          <p
                            role="alert"
                            className="flex items-center gap-1.5 text-xs text-destructive"
                          >
                            <AlertCircle
                              className="size-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{errors.templateSlug}</span>
                          </p>
                        )}

                        {selectedTemplate && (
                          <div className="flex items-center gap-4 rounded-lg border border-accent-border bg-accent-soft/45 p-3.5">
                            <div className="h-16 w-13 shrink-0 overflow-hidden rounded-sm border border-border bg-surface">
                              <Image
                                src={selectedTemplate.previewImage}
                                alt={selectedTemplate.previewAlt}
                                width={64}
                                height={80}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-medium text-accent">
                                Template aktif untuk pesanan ini
                              </p>
                              <p className="truncate font-serif text-xl font-medium text-foreground">
                                {selectedTemplate.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {selectedTemplate.categoryLabel} ·{" "}
                                {selectedTemplate.style} ·{" "}
                                {formatRupiah(selectedTemplate.demoPrice)} (demo)
                              </p>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Customer & Event Fields */}
                      <div className="grid gap-4 border-t border-border pt-6 sm:grid-cols-2">
                        <Input
                          label="Nama Lengkap Pemesan"
                          placeholder="Contoh: Nabila Putri"
                          leadingIcon={<User className="size-4" />}
                          value={values.customerName}
                          onChange={(event) =>
                            updateField("customerName", event.target.value)
                          }
                          error={errors.customerName}
                          required
                        />

                        <Input
                          label="Nomor WhatsApp"
                          type="tel"
                          placeholder="Contoh: 081234567890"
                          leadingIcon={<Phone className="size-4" />}
                          value={values.whatsapp}
                          onChange={(event) =>
                            updateField("whatsapp", event.target.value)
                          }
                          hint="Digunakan untuk koordinasi pesanan & akses undangan."
                          error={errors.whatsapp}
                          required
                        />

                        <Input
                          label="Email (Opsional)"
                          type="email"
                          placeholder="nama@contoh.com"
                          leadingIcon={<Mail className="size-4" />}
                          value={values.email}
                          onChange={(event) =>
                            updateField("email", event.target.value)
                          }
                          error={errors.email}
                        />

                        <Input
                          label="Tanggal Acara (Opsional)"
                          type="date"
                          leadingIcon={<Calendar className="size-4" />}
                          value={values.eventDate}
                          onChange={(event) =>
                            updateField("eventDate", event.target.value)
                          }
                        />

                        <div className="sm:col-span-2">
                          <Input
                            label="Nama / Judul Acara"
                            placeholder="Contoh: Pernikahan Raka & Nabila atau Aqiqah Syakira"
                            value={values.eventTitle}
                            onChange={(event) =>
                              updateField("eventTitle", event.target.value)
                            }
                            hint="Dapat diubah kembali nanti saat mengisi konten lengkap."
                            error={errors.eventTitle}
                            required
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                        <Link
                          href={
                            selectedTemplate
                              ? `/templates/${selectedTemplate.slug}`
                              : "/templates"
                          }
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                        >
                          <ArrowLeft className="size-4" aria-hidden="true" />
                          Kembali
                        </Link>

                        <Button
                          variant="primary"
                          size="lg"
                          onClick={handleNextFromStep1}
                        >
                          Lanjut Pilih Paket
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: easeOutExpo }}
                >
                  <Card variant="default" padding="lg">
                    <CardHeader>
                      <Badge variant="accent" size="sm" className="w-fit">
                        Langkah 2 dari 3
                      </Badge>
                      <CardTitle editorial className="mt-2 text-3xl">
                        Pilih Paket Layanan
                      </CardTitle>
                      <CardDescription>
                        Sesuaikan tingkat fitur dan pendampingan dengan
                        kebutuhan acara Anda. Seluruh biaya tambahan bersifat
                        contoh demo.
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="mt-6 space-y-5">
                      <div
                        role="radiogroup"
                        aria-label="Pilihan paket layanan"
                        className="space-y-3.5"
                      >
                        {packages.map((pkg) => {
                          const isSelected = values.packageId === pkg.id;

                          return (
                            <label
                              key={pkg.id}
                              className={cn(
                                "block cursor-pointer rounded-lg border p-5 transition-[border-color,background-color,box-shadow] duration-200",
                                isSelected
                                  ? "border-accent bg-accent-soft/40 shadow-xs"
                                  : "border-border bg-surface hover:border-border-strong",
                              )}
                            >
                              <div className="flex items-start gap-3.5">
                                <input
                                  type="radio"
                                  name="service-package"
                                  value={pkg.id}
                                  checked={isSelected}
                                  onChange={() =>
                                    updateField("packageId", pkg.id)
                                  }
                                  className="mt-1 size-4 accent-[var(--accent)]"
                                />

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-serif text-2xl font-medium text-foreground">
                                        {pkg.name}
                                      </span>
                                      {pkg.recommended && (
                                        <Badge variant="accent" size="sm">
                                          <Sparkles
                                            className="size-3"
                                            aria-hidden="true"
                                          />
                                          Rekomendasi
                                        </Badge>
                                      )}
                                    </div>
                                    <span className="text-sm font-semibold text-foreground">
                                      {pkg.additionalPrice === 0
                                        ? "Termasuk (Rp 0)"
                                        : `+ ${formatRupiah(pkg.additionalPrice)}`}
                                    </span>
                                  </div>

                                  <p className="mt-1 text-sm text-muted-foreground">
                                    {pkg.tagline}
                                  </p>
                                  <p className="mt-1 text-xs font-medium text-accent">
                                    {pkg.activeDurationLabel}
                                  </p>

                                  <ul className="mt-3.5 grid gap-2 border-t border-border/80 pt-3 text-xs text-foreground-secondary sm:grid-cols-2">
                                    {pkg.features.map((feature) => (
                                      <li
                                        key={feature}
                                        className="flex items-start gap-2"
                                      >
                                        <Check
                                          className="mt-0.5 size-3.5 shrink-0 text-accent"
                                          aria-hidden="true"
                                        />
                                        <span>{feature}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>

                      <Textarea
                        label="Catatan Tambahan untuk Pesanan (Opsional)"
                        placeholder="Misal: ingin menyertakan fitur amplop digital, bahasa undangan Inggris/Indonesia, atau catatan khusus lainnya..."
                        rows={3}
                        value={values.notes}
                        onChange={(event) =>
                          updateField("notes", event.target.value)
                        }
                      />

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                        <Button
                          variant="outline"
                          size="md"
                          onClick={() => {
                            setErrors({});
                            setStep(1);
                            scrollToTop();
                          }}
                        >
                          <ArrowLeft className="size-4" aria-hidden="true" />
                          Kembali
                        </Button>

                        <Button
                          variant="primary"
                          size="lg"
                          onClick={handleNextFromStep2}
                        >
                          Lanjut ke Ringkasan
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: easeOutExpo }}
                >
                  <form onSubmit={handleSubmitOrder} noValidate>
                    <Card variant="default" padding="lg">
                      <CardHeader>
                        <Badge variant="accent" size="sm" className="w-fit">
                          Langkah 3 dari 3
                        </Badge>
                        <CardTitle editorial className="mt-2 text-3xl">
                          Tinjau Ringkasan &amp; Persetujuan
                        </CardTitle>
                        <CardDescription>
                          Periksa kembali detail pesanan Anda sebelum
                          mengonfirmasi pembuatan pesanan pratinjau.
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="mt-6 space-y-6">
                        {/* Review Section 1: Customer */}
                        <div className="rounded-lg border border-border bg-surface-subtle p-5">
                          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                            <h3 className="text-xs font-semibold tracking-wider text-foreground uppercase">
                              Data Pemesan &amp; Acara
                            </h3>
                            <button
                              type="button"
                              onClick={() => setStep(1)}
                              className="cursor-pointer text-xs font-medium text-accent hover:underline"
                            >
                              Ubah
                            </button>
                          </div>
                          <dl className="mt-3 grid gap-2.5 text-sm sm:grid-cols-2">
                            <div>
                              <dt className="text-xs text-muted-foreground">
                                Nama Pemesan
                              </dt>
                              <dd className="font-medium text-foreground">
                                {values.customerName}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs text-muted-foreground">
                                Nomor WhatsApp
                              </dt>
                              <dd className="font-medium text-foreground">
                                {values.whatsapp}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs text-muted-foreground">
                                Judul Acara
                              </dt>
                              <dd className="font-medium text-foreground">
                                {values.eventTitle}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs text-muted-foreground">
                                Email / Tanggal Acara
                              </dt>
                              <dd className="font-medium text-foreground">
                                {[values.email || "—", values.eventDate || "—"].join(
                                  " · ",
                                )}
                              </dd>
                            </div>
                          </dl>
                        </div>

                        {/* Review Section 2: Package & Notes */}
                        <div className="rounded-lg border border-border bg-surface-subtle p-5">
                          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                            <h3 className="text-xs font-semibold tracking-wider text-foreground uppercase">
                              Template &amp; Paket Layanan
                            </h3>
                            <button
                              type="button"
                              onClick={() => setStep(2)}
                              className="cursor-pointer text-xs font-medium text-accent hover:underline"
                            >
                              Ubah
                            </button>
                          </div>
                          <dl className="mt-3 space-y-2 text-sm">
                            <div className="flex justify-between gap-3">
                              <dt className="text-muted-foreground">Template</dt>
                              <dd className="font-medium text-foreground">
                                {selectedTemplate?.name} (
                                {selectedTemplate?.categoryLabel})
                              </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                              <dt className="text-muted-foreground">Paket</dt>
                              <dd className="font-medium text-foreground">
                                {selectedPackage?.name} —{" "}
                                {selectedPackage?.activeDurationLabel}
                              </dd>
                            </div>
                            {values.notes.trim() && (
                              <div className="border-t border-border pt-2">
                                <dt className="text-xs text-muted-foreground">
                                  Catatan Tambahan
                                </dt>
                                <dd className="mt-0.5 text-foreground-secondary">
                                  {values.notes.trim()}
                                </dd>
                              </div>
                            )}
                          </dl>
                        </div>

                        {/* Explicit Agreement Checkbox */}
                        <div
                          className={cn(
                            "rounded-lg border p-4",
                            errors.agreedToTerms
                              ? "border-destructive bg-destructive-soft/50"
                              : "border-accent-border bg-accent-soft/45",
                          )}
                        >
                          <label
                            htmlFor={agreementId}
                            className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-foreground-secondary"
                          >
                            <input
                              id={agreementId}
                              type="checkbox"
                              checked={values.agreedToTerms}
                              onChange={(event) =>
                                updateField(
                                  "agreedToTerms",
                                  event.target.checked,
                                )
                              }
                              aria-invalid={
                                errors.agreedToTerms ? true : undefined
                              }
                              className="mt-1 size-4 shrink-0 accent-[var(--accent)]"
                            />
                            <span>
                              Saya menyetujui rincian informasi pesanan di atas
                              dan memahami bahwa langkah ini adalah{" "}
                              <strong className="font-semibold text-foreground">
                                pratinjau simulasi pemesanan
                              </strong>{" "}
                              tanpa pembayaran sungguhan serta belum tersimpan
                              permanen di database.
                            </span>
                          </label>

                          {errors.agreedToTerms && (
                            <p
                              role="alert"
                              className="mt-2.5 flex items-center gap-1.5 text-xs text-destructive"
                            >
                              <AlertCircle
                                className="size-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{errors.agreedToTerms}</span>
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                          <Button
                            variant="outline"
                            size="md"
                            onClick={() => {
                              setErrors({});
                              setStep(2);
                              scrollToTop();
                            }}
                            disabled={isSubmitting}
                          >
                            <ArrowLeft className="size-4" aria-hidden="true" />
                            Kembali
                          </Button>

                          <Button
                            type="submit"
                            variant="primary"
                            size="lg"
                            isLoading={isSubmitting}
                            loadingLabel="Memproses pratinjau..."
                          >
                            Konfirmasi Pesanan (Demo)
                            <ArrowRight className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Sticky Sidebar Summary */}
          <aside
            aria-label="Ringkasan pesanan saat ini"
            className="lg:sticky lg:top-24 lg:col-span-4"
          >
            <OrderSummaryCard
              template={selectedTemplate}
              selectedPackage={selectedPackage}
            />
          </aside>
        </div>
      )}
    </div>
  );
}
