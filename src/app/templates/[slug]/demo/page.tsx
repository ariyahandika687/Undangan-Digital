import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TemplateDemoViewer } from "@/features/templates/components/template-demo-viewer";
import {
  getAllTemplateSlugs,
  getTemplateBySlug,
} from "@/services/templates.service";

export function generateStaticParams() {
  return getAllTemplateSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const template = getTemplateBySlug(slug);

  if (!template) {
    return {
      title: "Demo Template Tidak Ditemukan",
    };
  }

  return {
    title: `Demo ${template.name}`,
    description: `Pratinjau langsung undangan digital ${template.name} (${template.categoryLabel}).`,
  };
}

export default async function TemplateDemoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const template = getTemplateBySlug(slug);

  if (!template) {
    notFound();
  }

  return <TemplateDemoViewer template={template} />;
}
