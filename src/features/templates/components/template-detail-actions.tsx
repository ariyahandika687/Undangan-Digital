import { Eye, Sparkles } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui";
import type { DemoTemplate } from "@/types/template";

interface TemplateDetailActionsProps {
  template: DemoTemplate;
}

export function TemplateDetailActions({
  template,
}: TemplateDetailActionsProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Link
        href={`/order?template=${template.slug}`}
        className={buttonVariants({
          variant: "primary",
          size: "lg",
          fullWidth: true,
        })}
      >
        <Sparkles className="size-4" aria-hidden="true" />
        Pilih Template
      </Link>

      <Link
        href={`/templates/${template.slug}/demo`}
        className={buttonVariants({
          variant: "outline",
          size: "lg",
          fullWidth: true,
        })}
      >
        <Eye className="size-4" aria-hidden="true" />
        Lihat Demo
      </Link>
    </div>
  );
}
