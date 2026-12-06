/**
 * Deterministic IDR currency formatter.
 * Uses manual grouping instead of `Intl.NumberFormat` so SSR and client
 * hydration always output the exact same string regardless of host locale.
 */
export function formatRupiah(amount: number): string {
  const integer = Math.round(Math.abs(amount));
  const formatted = integer
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${amount < 0 ? "-" : ""}Rp ${formatted}`;
}
