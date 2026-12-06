/**
 * Navigation structure for the Public Website (Navbar & Footer).
 * Items marked `comingSoon` are rendered with explicit non-interactive
 * indicators until their respective routes are implemented in later stages.
 */

export interface NavItem {
  label: string;
  href: string;
  description?: string;
  comingSoon?: boolean;
}

export const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Kategori",
    href: "/#kategori",
  },
  {
    label: "Template",
    href: "/templates",
  },
  {
    label: "Cara Kerja",
    href: "/#cara-kerja",
  },
  {
    label: "Desain Custom",
    href: "/custom",
  },
  {
    label: "FAQ",
    href: "/#faq",
  },
] as const;

export const FOOTER_PLATFORM_LINKS: readonly NavItem[] = [
  { label: "Katalog Template", href: "/templates" },
  { label: "Pesan Template", href: "/order" },
  { label: "Desain Custom", href: "/custom" },
  { label: "Customer Dashboard", href: "/#mulai", comingSoon: true },
] as const;

export const FOOTER_RESOURCE_LINKS: readonly NavItem[] = [
  { label: "Keunggulan", href: "/#keunggulan" },
  { label: "Ilustrasi Testimoni", href: "/#testimoni" },
  { label: "Pertanyaan Umum", href: "/#faq" },
  { label: "Mulai Buat", href: "/#mulai" },
] as const;
