"use client";

import {
  AlertCircle,
  Calendar,
  Link2,
  Mail,
  Phone,
  Send,
  User,
} from "lucide-react";
import { useId, useState, type FormEvent } from "react";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Textarea,
} from "@/components/ui";
import { INVITATION_CATEGORIES } from "@/config/categories";
import {
  hasFieldErrors,
  validateCustomRequest,
} from "@/features/orders/lib/order-validation";
import { cn } from "@/lib/cn";
import { submitCustomRequestDraft } from "@/services/orders.service";
import type { InvitationCategorySlug } from "@/types/invitation";
import type {
  CustomRequestFormValues,
  CustomRequestReceipt,
  FieldErrors,
} from "@/types/order";

import { CustomRequestConfirmation } from "./custom-request-confirmation";

const INITIAL_VALUES: CustomRequestFormValues = {
  customerName: "",
  whatsapp: "",
  email: "",
  categorySlug: "",
  eventDate: "",
  designConcept: "",
  designReference: "",
  additionalNotes: "",
};

export function CustomRequestForm() {
  const [values, setValues] = useState<CustomRequestFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FieldErrors<CustomRequestFormValues>>(
    {},
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<CustomRequestReceipt | null>(null);

  const categorySelectId = useId();

  const updateField = <K extends keyof CustomRequestFormValues>(
    field: K,
    nextValue: CustomRequestFormValues[K],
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateCustomRequest(values);

    if (hasFieldErrors(validationErrors) || !values.categorySlug) {
      setErrors(validationErrors);
      return;
    }

    const categoryObj = INVITATION_CATEGORIES.find(
      (item) => item.slug === values.categorySlug,
    );

    setIsSubmitting(true);
    try {
      const createdReceipt = await submitCustomRequestDraft({
        customerName: values.customerName.trim(),
        whatsapp: values.whatsapp.trim(),
        email: values.email.trim() || undefined,
        categorySlug: values.categorySlug,
        categoryLabel: categoryObj?.label ?? values.categorySlug,
        eventDate: values.eventDate || undefined,
        designConcept: values.designConcept.trim(),
        designReference: values.designReference.trim() || undefined,
        additionalNotes: values.additionalNotes.trim() || undefined,
      });

      setReceipt(createdReceipt);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setValues(INITIAL_VALUES);
    setErrors({});
    setReceipt(null);
  };

  if (receipt) {
    return (
      <CustomRequestConfirmation
        receipt={receipt}
        onCreateAnother={handleReset}
      />
    );
  }

  const errorCount = Object.keys(errors).length;

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Card variant="default" padding="lg">
        <CardHeader>
          <CardTitle editorial className="text-3xl">
            Formulir Brief Desain Custom
          </CardTitle>
          <CardDescription>
            Ceritakan kebutuhan acara dan arah visual yang Anda bayangkan.
            Kolom bertanda <span className="text-accent">*</span> wajib diisi.
          </CardDescription>
        </CardHeader>

        <CardContent className="mt-6 space-y-6">
          {errorCount > 0 && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-destructive-border bg-destructive-soft px-4 py-3 text-xs leading-relaxed text-destructive sm:text-sm"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                Terdapat {errorCount} kolom yang perlu dilengkapi atau diperbaiki
                sebelum mengirim permintaan.
              </span>
            </div>
          )}

          {/* Contact Section */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Nama Pelanggan"
              placeholder="Masukkan nama lengkap Anda"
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
              onChange={(event) => updateField("whatsapp", event.target.value)}
              hint="Tim kami akan menghubungi melalui WhatsApp."
              error={errors.whatsapp}
              required
            />

            <Input
              label="Email (Opsional)"
              type="email"
              placeholder="nama@contoh.com"
              leadingIcon={<Mail className="size-4" />}
              value={values.email}
              onChange={(event) => updateField("email", event.target.value)}
              error={errors.email}
            />

            <Input
              label="Tanggal Acara (Opsional)"
              type="date"
              leadingIcon={<Calendar className="size-4" />}
              value={values.eventDate}
              onChange={(event) => updateField("eventDate", event.target.value)}
            />
          </div>

          {/* Event Category */}
          <div className="space-y-1.5 border-t border-border pt-6">
            <label
              htmlFor={categorySelectId}
              className="block text-sm font-medium text-foreground"
            >
              Kategori Acara
              <span className="ml-0.5 text-accent" aria-hidden="true">
                *
              </span>
            </label>
            <select
              id={categorySelectId}
              value={values.categorySlug}
              onChange={(event) =>
                updateField(
                  "categorySlug",
                  event.target.value as InvitationCategorySlug | "",
                )
              }
              aria-invalid={errors.categorySlug ? true : undefined}
              className={cn(
                "h-10.5 w-full cursor-pointer rounded-md border bg-surface px-3.5 text-sm text-foreground shadow-xs transition-[border-color,box-shadow] focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25",
                errors.categorySlug
                  ? "border-destructive"
                  : "border-input hover:border-border-strong",
              )}
            >
              <option value="">— Pilih kategori acara —</option>
              {INVITATION_CATEGORIES.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.label} — {category.description}
                </option>
              ))}
            </select>
            {errors.categorySlug && (
              <p
                role="alert"
                className="flex items-center gap-1.5 text-xs text-destructive"
              >
                <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.categorySlug}</span>
              </p>
            )}
          </div>

          {/* Design Brief Fields */}
          <div className="space-y-4">
            <Textarea
              label="Konsep Desain yang Diinginkan"
              placeholder="Contoh: Gaya minimalis editorial dengan palet warm ivory & sage, ilustrasi bunga halus, serta bagian khusus untuk jadwal akad dan resepsi..."
              rows={4}
              value={values.designConcept}
              onChange={(event) =>
                updateField("designConcept", event.target.value)
              }
              hint="Jelaskan gaya visual, warna dominan, suasana acara, atau elemen khusus yang diinginkan."
              error={errors.designConcept}
              required
            />

            <Input
              label="Referensi Desain (Opsional)"
              placeholder="Tautan Pinterest, Instagram, nama template, atau moodboard..."
              leadingIcon={<Link2 className="size-4" />}
              value={values.designReference}
              onChange={(event) =>
                updateField("designReference", event.target.value)
              }
              hint="Dapat berupa tautan URL maupun deskripsi singkat referensi visual."
            />

            <Textarea
              label="Catatan Tambahan (Opsional)"
              placeholder="Contoh: butuh fitur RSVP VIP, bahasa undangan bilingual (ID/EN), atau estimasi waktu tayang..."
              rows={3}
              value={values.additionalNotes}
              onChange={(event) =>
                updateField("additionalNotes", event.target.value)
              }
            />
          </div>

          <div className="flex flex-col items-start justify-between gap-4 border-t border-border pt-5 sm:flex-row sm:items-center">
            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
              Mode simulasi frontend: data brief digunakan untuk pratinjau
              konfirmasi dan belum disimpan permanen ke server.
            </p>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              loadingLabel="Mengirim brief..."
            >
              <Send className="size-4" aria-hidden="true" />
              Kirim Permintaan Custom
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
