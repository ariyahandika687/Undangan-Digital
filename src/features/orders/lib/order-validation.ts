import type {
  CustomRequestFormValues,
  FieldErrors,
  TemplateOrderFormValues,
} from "@/types/order";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Extracts digits from a phone / WhatsApp input for reliable length validation.
 */
export function extractDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function validateWhatsapp(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Nomor WhatsApp wajib diisi agar kami dapat menghubungi Anda.";
  }

  const digits = extractDigits(trimmed);
  if (digits.length < 10 || digits.length > 15) {
    return "Masukkan nomor WhatsApp yang valid (10–15 digit angka).";
  }

  return undefined;
}

export function validateOptionalEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (!EMAIL_PATTERN.test(trimmed)) {
    return "Format alamat email belum valid.";
  }
  return undefined;
}

/**
 * Step 1 validation for Template Order Flow: Template + Customer & Event contact details.
 */
export function validateOrderContactStep(
  values: TemplateOrderFormValues,
): FieldErrors<TemplateOrderFormValues> {
  const errors: FieldErrors<TemplateOrderFormValues> = {};

  if (!values.templateSlug.trim()) {
    errors.templateSlug = "Silakan pilih salah satu template terlebih dahulu.";
  }

  if (values.customerName.trim().length < 2) {
    errors.customerName = "Nama lengkap minimal terdiri dari 2 karakter.";
  }

  const whatsappError = validateWhatsapp(values.whatsapp);
  if (whatsappError) {
    errors.whatsapp = whatsappError;
  }

  const emailError = validateOptionalEmail(values.email);
  if (emailError) {
    errors.email = emailError;
  }

  if (values.eventTitle.trim().length < 3) {
    errors.eventTitle =
      "Tuliskan nama singkat acara (contoh: Pernikahan Raka & Nabila).";
  }

  return errors;
}

/**
 * Step 2 validation for Template Order Flow: Package selection.
 */
export function validateOrderPackageStep(
  values: TemplateOrderFormValues,
): FieldErrors<TemplateOrderFormValues> {
  const errors: FieldErrors<TemplateOrderFormValues> = {};

  if (!values.packageId) {
    errors.packageId = "Pilih salah satu paket layanan terlebih dahulu.";
  }

  return errors;
}

/**
 * Step 3 validation for Template Order Flow: Explicit agreement before confirmation.
 */
export function validateOrderAgreementStep(
  values: TemplateOrderFormValues,
): FieldErrors<TemplateOrderFormValues> {
  const errors: FieldErrors<TemplateOrderFormValues> = {};

  if (!values.agreedToTerms) {
    errors.agreedToTerms =
      "Centang persetujuan informasi pesanan sebelum melanjutkan.";
  }

  return errors;
}

/**
 * Full Template Order validation (reusable on submit and future Server Actions).
 */
export function validateFullTemplateOrder(
  values: TemplateOrderFormValues,
): FieldErrors<TemplateOrderFormValues> {
  return {
    ...validateOrderContactStep(values),
    ...validateOrderPackageStep(values),
    ...validateOrderAgreementStep(values),
  };
}

/**
 * Full Custom Invitation Request form validation (reusable on client & future Server Actions).
 */
export function validateCustomRequest(
  values: CustomRequestFormValues,
): FieldErrors<CustomRequestFormValues> {
  const errors: FieldErrors<CustomRequestFormValues> = {};

  if (values.customerName.trim().length < 2) {
    errors.customerName = "Nama pelanggan minimal terdiri dari 2 karakter.";
  }

  const whatsappError = validateWhatsapp(values.whatsapp);
  if (whatsappError) {
    errors.whatsapp = whatsappError;
  }

  const emailError = validateOptionalEmail(values.email);
  if (emailError) {
    errors.email = emailError;
  }

  if (!values.categorySlug) {
    errors.categorySlug = "Pilih kategori acara terlebih dahulu.";
  }

  if (values.designConcept.trim().length < 15) {
    errors.designConcept =
      "Jelaskan konsep desain yang diinginkan (minimal 15 karakter agar tim dapat memahaminya).";
  }

  return errors;
}

export function hasFieldErrors<T>(errors: FieldErrors<T>): boolean {
  return Object.keys(errors).length > 0;
}
