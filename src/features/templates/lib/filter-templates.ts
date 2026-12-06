import type { InvitationCategorySlug } from "@/types/invitation";
import type { DemoTemplate } from "@/types/template";

export type CategoryFilter = "all" | InvitationCategorySlug;
export type PriceRangeFilter =
  | "all"
  | "under-100k"
  | "100k-175k"
  | "above-175k";
export type TemplateSortOption = "newest" | "price-asc" | "price-desc";

export interface TemplateFilterState {
  search: string;
  category: CategoryFilter;
  priceRange: PriceRangeFilter;
  sort: TemplateSortOption;
}

export const DEFAULT_TEMPLATE_FILTERS: TemplateFilterState = {
  search: "",
  category: "all",
  priceRange: "all",
  sort: "newest",
};

export const PRICE_RANGE_OPTIONS: readonly {
  value: PriceRangeFilter;
  label: string;
}[] = [
  { value: "all", label: "Semua Harga" },
  { value: "under-100k", label: "< Rp 100.000" },
  { value: "100k-175k", label: "Rp 100.000 – Rp 175.000" },
  { value: "above-175k", label: "> Rp 175.000" },
] as const;

export const SORT_OPTIONS: readonly {
  value: TemplateSortOption;
  label: string;
}[] = [
  { value: "newest", label: "Terbaru" },
  { value: "price-asc", label: "Harga Termurah" },
  { value: "price-desc", label: "Harga Termahal" },
] as const;

function matchesPriceRange(price: number, range: PriceRangeFilter): boolean {
  switch (range) {
    case "under-100k":
      return price < 100000;
    case "100k-175k":
      return price >= 100000 && price <= 175000;
    case "above-175k":
      return price > 175000;
    case "all":
    default:
      return true;
  }
}

/**
 * Pure filtering & sorting business logic for the template catalog.
 */
export function filterAndSortTemplates(
  templates: readonly DemoTemplate[],
  state: TemplateFilterState,
): DemoTemplate[] {
  const normalizedQuery = state.search.trim().toLowerCase();

  const filtered = templates.filter((template) => {
    if (
      state.category !== "all" &&
      template.categorySlug !== state.category
    ) {
      return false;
    }

    if (!matchesPriceRange(template.demoPrice, state.priceRange)) {
      return false;
    }

    if (normalizedQuery) {
      const searchable = [
        template.name,
        template.categoryLabel,
        template.style,
        template.tagline,
      ]
        .join(" ")
        .toLowerCase();

      if (!searchable.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];

  switch (state.sort) {
    case "price-asc":
      sorted.sort((a, b) => a.demoPrice - b.demoPrice);
      break;
    case "price-desc":
      sorted.sort((a, b) => b.demoPrice - a.demoPrice);
      break;
    case "newest":
    default:
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
  }

  return sorted;
}
