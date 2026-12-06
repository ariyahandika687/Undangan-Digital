/**
 * Global site configuration (public, non-secret values only).
 * Secrets must never be placed here — use server-only env variables.
 */
export const siteConfig = {
  name: "Undangan Digital",
  shortName: "Undangan",
  tagline: "Momen berharga, dikemas dengan elegan.",
  description:
    "Platform undangan digital premium untuk pernikahan, ulang tahun, aqiqah, dan berbagai acara spesial Anda.",
  locale: "id_ID",
  copyrightYear: 2026,
} as const;

export type SiteConfig = typeof siteConfig;
