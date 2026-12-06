"use client";

import { useMemo, useState } from "react";

import { TemplateCard } from "@/features/templates/components/template-card";
import { cn } from "@/lib/cn";
import type { InvitationCategorySlug } from "@/types/invitation";
import type { DemoTemplate } from "@/types/template";

import {
  TemplatePreviewModal,
  type TemplateModalMode,
} from "./template-preview-modal";

interface TemplateShowcaseProps {
  templates: readonly DemoTemplate[];
}

type FilterOption = "all" | InvitationCategorySlug;

export function TemplateShowcase({ templates }: TemplateShowcaseProps) {
  const [activeFilter, setActiveFilter] = useState<FilterOption>("all");
  const [selectedTemplate, setSelectedTemplate] = useState<DemoTemplate | null>(
    null,
  );
  const [modalMode, setModalMode] = useState<TemplateModalMode>("demo");

  const filterTabs = useMemo(() => {
    const seen = new Map<InvitationCategorySlug, string>();
    for (const tpl of templates) {
      if (!seen.has(tpl.categorySlug)) {
        seen.set(tpl.categorySlug, tpl.categoryLabel);
      }
    }
    return [
      { value: "all" as const, label: `Semua (${templates.length})` },
      ...Array.from(seen.entries()).map(([slug, label]) => ({
        value: slug,
        label,
      })),
    ];
  }, [templates]);

  const visibleTemplates = useMemo(() => {
    if (activeFilter === "all") return templates;
    return templates.filter((tpl) => tpl.categorySlug === activeFilter);
  }, [activeFilter, templates]);

  const openModal = (template: DemoTemplate, mode: TemplateModalMode) => {
    setSelectedTemplate(template);
    setModalMode(mode);
  };

  return (
    <>
      {/* Filter bar */}
      <div
        role="tablist"
        aria-label="Filter kategori template demo"
        className="mt-8 flex flex-wrap items-center gap-2"
      >
        {filterTabs.map((tab) => {
          const isActive = activeFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveFilter(tab.value)}
              className={cn(
                "cursor-pointer rounded-pill border px-4 py-2 text-xs font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
                isActive
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface text-foreground-secondary hover:border-border-strong hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Reusable Template Cards Grid */}
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visibleTemplates.map((template) => (
          <TemplateCard
            key={template.id}
            template={template}
            onPreview={(tpl) => openModal(tpl, "demo")}
          />
        ))}
      </div>

      <TemplatePreviewModal
        template={selectedTemplate}
        mode={modalMode}
        onModeChange={setModalMode}
        onClose={() => setSelectedTemplate(null)}
      />
    </>
  );
}
