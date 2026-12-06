import { ArrowUpRight, Eye, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import {
  Badge,
  Button,
  buttonVariants,
  Card,
  CardContent,
  CardFooter,
  CardTitle,
} from "@/components/ui";
import { formatRupiah } from "@/lib/format";
import type { DemoTemplate } from "@/types/template";

export interface TemplateCardProps {
  template: DemoTemplate;
  /** Optional click handler for "Pilih Template". Falls back to the detail page link when omitted. */
  onSelect?: (template: DemoTemplate) => void;
  /** Optional click handler for "Lihat Demo". Defaults to linking to `/templates/[slug]/demo`. */
  onPreview?: (template: DemoTemplate) => void;
}

export function TemplateCard({
  template,
  onSelect,
  onPreview,
}: TemplateCardProps) {
  const detailHref = `/templates/${template.slug}`;
  const demoHref = `/templates/${template.slug}/demo`;
  const orderHref = `/order?template=${template.slug}`;

  return (
    <Card
      variant="default"
      padding="none"
      interactive
      className="group flex h-full flex-col overflow-hidden"
    >
      {/* Thumbnail preview linking to template detail */}
      <Link
        href={detailHref}
        className="relative block aspect-[4/5] w-full overflow-hidden border-b border-border bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <Image
          src={template.previewImage}
          alt={template.previewAlt}
          width={400}
          height={500}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />

        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <Badge variant="solid" size="sm">
            {template.categoryLabel}
          </Badge>
          {template.isPopular && (
            <Badge variant="accent" size="sm">
              <Star className="size-3 fill-current" aria-hidden="true" />
              Populer
            </Badge>
          )}
          {!template.isPopular && template.badge && (
            <Badge variant="accent" size="sm">
              {template.badge}
            </Badge>
          )}
        </div>
      </Link>

      {/* Template information */}
      <CardContent className="mt-0 flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={detailHref}
              className="inline-block rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CardTitle
                editorial
                className="text-2xl transition-colors group-hover:text-accent"
              >
                {template.name}
              </CardTitle>
            </Link>
            <p className="mt-0.5 text-[11px] font-medium tracking-wider text-accent uppercase">
              {template.style}
            </p>
          </div>
          <Link
            href={detailHref}
            aria-label={`Lihat detail template ${template.name}`}
            className="mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:border-accent-border hover:bg-accent-soft hover:text-accent"
          >
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <p className="mt-2.5 flex-1 text-sm leading-relaxed text-muted-foreground">
          {template.tagline}
        </p>

        {/* Indicative Demo Price */}
        <div className="mt-4 flex items-baseline justify-between gap-2 rounded-md bg-surface-subtle px-3.5 py-2.5">
          <div>
            <span className="block text-[11px] text-muted-foreground">
              Harga contoh (data demo)
            </span>
            <span className="font-serif text-xl font-semibold text-foreground">
              {formatRupiah(template.demoPrice)}
            </span>
          </div>
          <Link
            href={detailHref}
            className="text-xs font-medium text-accent underline-offset-4 hover:underline"
          >
            Detail
          </Link>
        </div>
      </CardContent>

      {/* Primary actions */}
      <CardFooter className="mt-0 grid grid-cols-2 gap-2.5 border-t border-border p-4">
        {onPreview ? (
          <Button
            variant="outline"
            size="sm"
            fullWidth
            onClick={() => onPreview(template)}
          >
            <Eye className="size-3.5" aria-hidden="true" />
            Lihat Demo
          </Button>
        ) : (
          <Link
            href={demoHref}
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              fullWidth: true,
            })}
          >
            <Eye className="size-3.5" aria-hidden="true" />
            Lihat Demo
          </Link>
        )}

        {onSelect ? (
          <Button
            variant="primary"
            size="sm"
            fullWidth
            onClick={() => onSelect(template)}
          >
            Pilih Template
          </Button>
        ) : (
          <Link
            href={orderHref}
            className={buttonVariants({
              variant: "primary",
              size: "sm",
              fullWidth: true,
            })}
          >
            Pilih Template
          </Link>
        )}
      </CardFooter>
    </Card>
  );
}
