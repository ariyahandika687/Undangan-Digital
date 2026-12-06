/**
 * Typed metadata mirror for key design tokens.
 * The single source of truth for runtime styling remains CSS custom properties
 * in `src/app/globals.css`. This file provides structured documentation &
 * typed references for design-system previews and future theme utilities.
 */

export interface ColorSwatch {
  name: string;
  token: string;
  hex: string;
  usage: string;
  surfaceClass: string;
  bordered?: boolean;
}

export const BRAND_SWATCHES: readonly ColorSwatch[] = [
  {
    name: "Warm Ivory",
    token: "--background",
    hex: "#FBFAF7",
    usage: "Kanvas utama halaman",
    surfaceClass: "bg-background",
    bordered: true,
  },
  {
    name: "Pure Surface",
    token: "--surface",
    hex: "#FFFFFF",
    usage: "Card, panel, dan field input",
    surfaceClass: "bg-surface",
    bordered: true,
  },
  {
    name: "Soft Linen",
    token: "--surface-subtle",
    hex: "#F5F2EB",
    usage: "Band seksi dan area sekunder",
    surfaceClass: "bg-surface-subtle",
    bordered: true,
  },
  {
    name: "Deep Charcoal",
    token: "--primary",
    hex: "#1C1917",
    usage: "Heading, teks utama, CTA primer",
    surfaceClass: "bg-primary",
  },
  {
    name: "Muted Stone",
    token: "--muted-foreground",
    hex: "#6C655E",
    usage: "Deskripsi, metadata, caption",
    surfaceClass: "bg-muted-foreground",
  },
  {
    name: "Muted Bronze",
    token: "--accent",
    hex: "#9A7744",
    usage: "Aksen champagne, fokus, sorotan",
    surfaceClass: "bg-accent",
  },
  {
    name: "Soft Champagne",
    token: "--accent-soft",
    hex: "#F3EADB",
    usage: "Highlight lembut & wadah ikon",
    surfaceClass: "bg-accent-soft",
    bordered: true,
  },
  {
    name: "Warm Hairline",
    token: "--border",
    hex: "#E6E1D6",
    usage: "Garis pemisah & tepi komponen",
    surfaceClass: "bg-border",
  },
] as const;

export const RADIUS_TOKENS = [
  { name: "xs", token: "--radius-xs", value: "6px", className: "rounded-xs" },
  { name: "sm", token: "--radius-sm", value: "8px", className: "rounded-sm" },
  { name: "md", token: "--radius-md", value: "12px", className: "rounded-md" },
  { name: "lg", token: "--radius-lg", value: "16px", className: "rounded-lg" },
  { name: "xl", token: "--radius-xl", value: "22px", className: "rounded-xl" },
  {
    name: "pill",
    token: "--radius-pill",
    value: "9999px",
    className: "rounded-pill",
  },
] as const;

export const SHADOW_TOKENS = [
  {
    name: "xs",
    token: "--shadow-xs",
    usage: "Input & tombol ringan",
    className: "shadow-xs",
  },
  {
    name: "sm",
    token: "--shadow-sm",
    usage: "Card standar saat hover",
    className: "shadow-sm",
  },
  {
    name: "md",
    token: "--shadow-md",
    usage: "Card elevated & popover",
    className: "shadow-md",
  },
  {
    name: "accent",
    token: "--shadow-accent",
    usage: "Sorotan interaksi aksen",
    className: "shadow-accent",
  },
] as const;
