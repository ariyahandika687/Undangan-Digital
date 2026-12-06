"use client";

import {
  ArrowUpDown,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useId, useMemo, useState } from "react";

import { Badge, Button, Card } from "@/components/ui";
import { INVITATION_CATEGORIES } from "@/config/categories";
import {
  DEFAULT_TEMPLATE_FILTERS,
  filterAndSortTemplates,
  PRICE_RANGE_OPTIONS,
  SORT_OPTIONS,
  type CategoryFilter,
  type PriceRangeFilter,
  type TemplateFilterState,
  type TemplateSortOption,
} from "@/features/templates/lib/filter-templates";
import { cn } from "@/lib/cn";
import {
  INVITATION_CATEGORY_SLUGS,
  type InvitationCategorySlug,
} from "@/types/invitation";
import type { DemoTemplate } from "@/types/template";

import { TemplateCard } from "./template-card";

interface CatalogBrowserProps {
  templates: readonly DemoTemplate[];
}

function parseInitialCategory(param: string | null): CategoryFilter {
  if (!param) return "all";
  if (
    (INVITATION_CATEGORY_SLUGS as readonly string[]).includes(param)
  ) {
    return param as InvitationCategorySlug;
  }
  return "all";
}

export function CatalogBrowser({ templates }: CatalogBrowserProps) {
  const searchParams = useSearchParams();
  const initialCategory = parseInitialCategory(searchParams.get("category"));

  const [filters, setFilters] = useState<TemplateFilterState>({
    ...DEFAULT_TEMPLATE_FILTERS,
    category: initialCategory,
  });

  const searchInputId = useId();
  const priceSelectId = useId();
  const sortSelectId = useId();

  // Category counts based on all templates so pills remain stable while browsing
  const categoryCounts = useMemo(() => {
    const counts = new Map<InvitationCategorySlug, number>();
    for (const template of templates) {
      counts.set(
        template.categorySlug,
        (counts.get(template.categorySlug) ?? 0) + 1,
      );
    }
    return counts;
  }, [templates]);

  const results = useMemo(
    () => filterAndSortTemplates(templates, filters),
    [templates, filters],
  );

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.category !== "all" ||
    filters.priceRange !== "all" ||
    filters.sort !== "newest";

  const resetFilters = () => {
    setFilters(DEFAULT_TEMPLATE_FILTERS);
  };

  return (
    <div className="space-y-8">
      {/* Filter & Search Panel */}
      <Card variant="default" padding="md" className="space-y-5">
        <div className="grid gap-4 md:grid-cols-12 md:items-end">
          {/* Search by name */}
          <div className="md:col-span-5">
            <label
              htmlFor={searchInputId}
              className="mb-1.5 block text-xs font-semibold tracking-wider text-foreground-secondary uppercase"
            >
              Cari Template
            </label>
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id={searchInputId}
                type="search"
                value={filters.search}
                onChange={(event) =>
                  setFilters((prev) => ({
                    ...prev,
                    search: event.target.value,
                  }))
                }
                placeholder="Cari nama template, mis. Atelier, Noor, Summit..."
                className="h-10.5 w-full rounded-md border border-input bg-surface pr-10 pl-10 text-sm text-foreground shadow-xs transition-[border-color,box-shadow] placeholder:text-muted-foreground/75 hover:border-border-strong focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
              />
              {filters.search && (
                <button
                  type="button"
                  aria-label="Hapus kata kunci pencarian"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, search: "" }))
                  }
                  className="absolute right-2.5 flex size-6 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Price range filter */}
          <div className="md:col-span-4">
            <label
              htmlFor={priceSelectId}
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-foreground-secondary uppercase"
            >
              <SlidersHorizontal className="size-3.5 text-accent" aria-hidden="true" />
              Rentang Harga (Demo)
            </label>
            <select
              id={priceSelectId}
              value={filters.priceRange}
              onChange={(event) =>
                setFilters((prev) => ({
                  ...prev,
                  priceRange: event.target.value as PriceRangeFilter,
                }))
              }
              className="h-10.5 w-full cursor-pointer rounded-md border border-input bg-surface px-3.5 text-sm text-foreground shadow-xs transition-[border-color,box-shadow] hover:border-border-strong focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
            >
              {PRICE_RANGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Sorting */}
          <div className="md:col-span-3">
            <label
              htmlFor={sortSelectId}
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-foreground-secondary uppercase"
            >
              <ArrowUpDown className="size-3.5 text-accent" aria-hidden="true" />
              Urutkan
            </label>
            <select
              id={sortSelectId}
              value={filters.sort}
              onChange={(event) =>
                setFilters((prev) => ({
                  ...prev,
                  sort: event.target.value as TemplateSortOption,
                }))
              }
              className="h-10.5 w-full cursor-pointer rounded-md border border-input bg-surface px-3.5 text-sm text-foreground shadow-xs transition-[border-color,box-shadow] hover:border-border-strong focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category filter pills */}
        <div className="border-t border-border pt-4">
          <p className="mb-2.5 text-xs font-semibold tracking-wider text-foreground-secondary uppercase">
            Kategori Acara
          </p>
          <div
            role="tablist"
            aria-label="Filter berdasarkan kategori acara"
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filters.category === "all"}
              onClick={() =>
                setFilters((prev) => ({ ...prev, category: "all" }))
              }
              className={cn(
                "cursor-pointer rounded-pill border px-3.5 py-1.5 text-xs font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
                filters.category === "all"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground-secondary hover:border-border-strong hover:text-foreground",
              )}
            >
              Semua ({templates.length})
            </button>

            {INVITATION_CATEGORIES.map((category) => {
              const isActive = filters.category === category.slug;
              const count = categoryCounts.get(category.slug) ?? 0;

              return (
                <button
                  key={category.slug}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      category: category.slug,
                    }))
                  }
                  className={cn(
                    "cursor-pointer rounded-pill border px-3.5 py-1.5 text-xs font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
                    isActive
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground-secondary hover:border-border-strong hover:text-foreground",
                  )}
                >
                  {category.label} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Results summary & reset bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="text-sm text-foreground-secondary" aria-live="polite">
            Menampilkan{" "}
            <strong className="font-semibold text-foreground">
              {results.length}
            </strong>{" "}
            dari {templates.length} template demo
          </p>
          {filters.category !== "all" && (
            <Badge variant="accent" size="sm">
              Kategori:{" "}
              {INVITATION_CATEGORIES.find((c) => c.slug === filters.category)
                ?.label ?? filters.category}
            </Badge>
          )}
        </div>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Reset Filter
          </Button>
        )}
      </div>

      {/* Results Grid or Empty State */}
      {results.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((template) => (
            <TemplateCard key={template.id} template={template} />
          ))}
        </div>
      ) : (
        <Card
          variant="subtle"
          padding="lg"
          className="mx-auto flex max-w-xl flex-col items-center py-14 text-center"
        >
          <span className="flex size-12 items-center justify-center rounded-full border border-accent-border bg-accent-soft text-accent">
            <SearchX className="size-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-2xl font-medium text-foreground sm:text-3xl">
            Template yang cocok tidak ditemukan.
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            Tidak ada template yang sesuai dengan kombinasi pencarian atau
            filter saat ini. Coba ubah kata kunci, pilih kategori lain, atau
            reset filter untuk melihat seluruh koleksi.
          </p>
          <div className="mt-6">
            <Button variant="primary" size="md" onClick={resetFilters}>
              <RotateCcw className="size-4" aria-hidden="true" />
              Reset Semua Filter
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
