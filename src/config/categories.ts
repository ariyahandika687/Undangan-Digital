import type { InvitationCategory } from "@/types/invitation";

/**
 * Static category metadata. This is product configuration (not user data),
 * so it lives in code. Templates and orders will reference these slugs.
 */
export const INVITATION_CATEGORIES: readonly InvitationCategory[] = [
  { slug: "wedding", label: "Wedding", description: "Pernikahan & resepsi" },
  { slug: "birthday", label: "Birthday", description: "Ulang tahun" },
  { slug: "aqiqah", label: "Aqiqah", description: "Syukuran kelahiran" },
  { slug: "khitanan", label: "Khitanan", description: "Syukuran khitan" },
  { slug: "graduation", label: "Graduation", description: "Wisuda & kelulusan" },
  { slug: "anniversary", label: "Anniversary", description: "Hari jadi" },
  { slug: "gathering", label: "Gathering", description: "Reuni & kumpul keluarga" },
  {
    slug: "corporate-event",
    label: "Corporate Event",
    description: "Acara perusahaan",
  },
] as const;
