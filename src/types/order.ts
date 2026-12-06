import type { InvitationCategorySlug } from "@/types/invitation";

/**
 * Domain types for Template Orders and Custom Invitation Requests.
 * Designed with clean submission payloads so connecting Supabase / Server Actions
 * later only requires wiring `src/services/orders.service.ts`.
 */

export type ServicePackageId = "essential" | "signature" | "concierge";

export interface ServicePackage {
  id: ServicePackageId;
  name: string;
  tagline: string;
  /** Additional demo fee on top of base template demo price. */
  additionalPrice: number;
  activeDurationLabel: string;
  recommended?: boolean;
  features: readonly string[];
}

export interface TemplateOrderFormValues {
  templateSlug: string;
  customerName: string;
  whatsapp: string;
  email: string;
  eventTitle: string;
  eventDate: string;
  packageId: ServicePackageId;
  notes: string;
  agreedToTerms: boolean;
}

export interface TemplateOrderSubmission {
  templateId: string;
  templateSlug: string;
  templateName: string;
  categoryLabel: string;
  baseDemoPrice: number;
  packageId: ServicePackageId;
  packageName: string;
  packageAdditionalPrice: number;
  estimatedTotalDemoPrice: number;
  customerName: string;
  whatsapp: string;
  email?: string;
  eventTitle: string;
  eventDate?: string;
  notes?: string;
  agreedToTerms: true;
}

export interface TemplateOrderReceipt {
  referenceCode: string;
  submittedAtIso: string;
  /** Explicitly false until Supabase persistence is enabled in a later stage. */
  persisted: false;
  order: TemplateOrderSubmission;
}

export interface CustomRequestFormValues {
  customerName: string;
  whatsapp: string;
  email: string;
  categorySlug: InvitationCategorySlug | "";
  eventDate: string;
  designConcept: string;
  designReference: string;
  additionalNotes: string;
}

export interface CustomRequestSubmission {
  customerName: string;
  whatsapp: string;
  email?: string;
  categorySlug: InvitationCategorySlug;
  categoryLabel: string;
  eventDate?: string;
  designConcept: string;
  designReference?: string;
  additionalNotes?: string;
}

export interface CustomRequestReceipt {
  referenceCode: string;
  submittedAtIso: string;
  /** Explicitly false until Supabase persistence is enabled in a later stage. */
  persisted: false;
  request: CustomRequestSubmission;
}

export type FieldErrors<T> = Partial<Record<keyof T, string>>;
