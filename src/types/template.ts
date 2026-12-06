import type { InvitationCategorySlug } from "@/types/invitation";

export interface TemplateThemePalette {
  surface: string;
  primary: string;
  accent: string;
  muted: string;
}

export interface TemplateDesignTheme {
  name: string;
  mood: string;
  typographyPair: string;
  palette: TemplateThemePalette;
}

export interface TemplateDemoSample {
  overline: string;
  eventTitle: string;
  subtitle: string;
  dateLabel: string;
  timeLabel: string;
  venueLabel: string;
  sampleUrlSlug: string;
  surfaceHex: string;
  textHex: string;
  accentHex: string;
  greetingNote: string;
  agenda: readonly { label: string; time: string }[];
}

export interface DemoTemplate {
  id: string;
  slug: string;
  name: string;
  categorySlug: InvitationCategorySlug;
  categoryLabel: string;
  style: string;
  tagline: string;
  description: string;
  /** Indicative demo price only — not connected to live pricing/payment yet. */
  demoPrice: number;
  previewImage: string;
  previewAlt: string;
  isFeatured: boolean;
  isPopular: boolean;
  /** ISO date string (YYYY-MM-DD) used for deterministic newest-first sorting. */
  createdAt: string;
  badge?: string;
  theme: TemplateDesignTheme;
  features: readonly string[];
  demoSample: TemplateDemoSample;
}
