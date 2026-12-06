import localFont from "next/font/local";

/**
 * Self-hosted font configuration via Fontsource + `next/font/local`.
 *
 * Benefits:
 * - Zero external network dependency at build time (deterministic builds).
 * - Automatic font preloading, CSS variable injection, and fallback metrics
 *   to minimize Cumulative Layout Shift (CLS).
 * - Plus Jakarta Sans (variable) for clean modern UI/body copy.
 * - Cormorant Garamond (400/500/600 normal & italic) for refined editorial headings.
 */

export const fontSans = localFont({
  variable: "--font-jakarta",
  display: "swap",
  preload: true,
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
  src: [
    {
      path: "../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
      weight: "200 800",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-italic.woff2",
      weight: "200 800",
      style: "italic",
    },
  ],
});

export const fontSerif = localFont({
  variable: "--font-cormorant",
  display: "swap",
  preload: true,
  fallback: ["ui-serif", "Georgia", "Cambria", "serif"],
  src: [
    {
      path: "../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-italic.woff2",
      weight: "400",
      style: "italic",
    },
    {
      path: "../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-italic.woff2",
      weight: "500",
      style: "italic",
    },
    {
      path: "../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-italic.woff2",
      weight: "600",
      style: "italic",
    },
  ],
});
