/**
 * Domain types for invitations.
 * These are UI/domain-level types only — database row types will be
 * generated from Supabase later and mapped into these shapes in `services/`.
 */

export const INVITATION_CATEGORY_SLUGS = [
  "wedding",
  "birthday",
  "aqiqah",
  "khitanan",
  "graduation",
  "anniversary",
  "gathering",
  "corporate-event",
] as const;

export type InvitationCategorySlug = (typeof INVITATION_CATEGORY_SLUGS)[number];

export interface InvitationCategory {
  slug: InvitationCategorySlug;
  label: string;
  description: string;
}
