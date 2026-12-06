import { SERVICE_PACKAGES } from "@/features/orders/data/service-packages";
import type {
  CustomRequestReceipt,
  CustomRequestSubmission,
  ServicePackage,
  ServicePackageId,
  TemplateOrderReceipt,
  TemplateOrderSubmission,
} from "@/types/order";

/**
 * Order & Custom Request service adapter layer.
 *
 * Currently operates strictly in frontend demo mode (no database writes,
 * no payment processing). When Supabase is integrated in a later stage,
 * replace `submitTemplateOrderDraft` and `submitCustomRequestDraft` with
 * Server Actions or Route Handlers backed by Supabase PostgreSQL.
 */

export function getServicePackages(): readonly ServicePackage[] {
  return SERVICE_PACKAGES;
}

export function getServicePackageById(
  id: ServicePackageId,
): ServicePackage | undefined {
  return SERVICE_PACKAGES.find((pkg) => pkg.id === id);
}

export function calculateEstimatedDemoTotal(
  baseDemoPrice: number,
  packageId: ServicePackageId,
): number {
  const pkg = getServicePackageById(packageId);
  return baseDemoPrice + (pkg?.additionalPrice ?? 0);
}

function generateDemoReference(prefix: "ORD" | "CST", seedText: string): string {
  const cleanSeed = seedText
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 4)
    .padEnd(4, "X");
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `DEMO-${prefix}-${cleanSeed}-${suffix}`;
}

export async function submitTemplateOrderDraft(
  payload: TemplateOrderSubmission,
): Promise<TemplateOrderReceipt> {
  // Brief simulated delay so users clearly see the submitting state
  await new Promise((resolve) => setTimeout(resolve, 450));

  return {
    referenceCode: generateDemoReference("ORD", payload.templateSlug),
    submittedAtIso: new Date().toISOString(),
    persisted: false,
    order: payload,
  };
}

export async function submitCustomRequestDraft(
  payload: CustomRequestSubmission,
): Promise<CustomRequestReceipt> {
  await new Promise((resolve) => setTimeout(resolve, 450));

  return {
    referenceCode: generateDemoReference("CST", payload.categorySlug),
    submittedAtIso: new Date().toISOString(),
    persisted: false,
    request: payload,
  };
}
