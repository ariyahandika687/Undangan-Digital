import { DEMO_TEMPLATES } from "@/features/templates/data/demo-templates";
import type { InvitationCategorySlug } from "@/types/invitation";
import type { DemoTemplate } from "@/types/template";

/**
 * Template data access layer.
 *
 * Currently reads from the local demo dataset (`DEMO_TEMPLATES`).
 * When Supabase PostgreSQL is integrated in a later stage, only this service
 * needs to be updated to query the database and map rows into `DemoTemplate`.
 */

export function getTemplates(): readonly DemoTemplate[] {
  return DEMO_TEMPLATES;
}

export function getFeaturedTemplates(): readonly DemoTemplate[] {
  return DEMO_TEMPLATES.filter((template) => template.isFeatured);
}

export function getTemplateBySlug(slug: string): DemoTemplate | undefined {
  return DEMO_TEMPLATES.find((template) => template.slug === slug);
}

export function getAllTemplateSlugs(): string[] {
  return DEMO_TEMPLATES.map((template) => template.slug);
}

export function getRelatedTemplates(
  currentSlug: string,
  categorySlug: InvitationCategorySlug,
  limit = 3,
): readonly DemoTemplate[] {
  const sameCategory = DEMO_TEMPLATES.filter(
    (tpl) => tpl.slug !== currentSlug && tpl.categorySlug === categorySlug,
  );

  if (sameCategory.length >= limit) {
    return sameCategory.slice(0, limit);
  }

  const others = DEMO_TEMPLATES.filter(
    (tpl) => tpl.slug !== currentSlug && tpl.categorySlug !== categorySlug,
  );

  return [...sameCategory, ...others].slice(0, limit);
}
