import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { CategoryIcon } from "@/components/shared/category-icon";
import { Card, Container, SectionHeading } from "@/components/ui";
import { INVITATION_CATEGORIES } from "@/config/categories";

export function CategoriesSection() {
  return (
    <section
      id="kategori"
      aria-labelledby="categories-heading"
      className="scroll-mt-20 py-16 sm:py-22"
    >
      <Container>
        <SectionHeading
          id="categories-heading"
          eyebrow="Kategori Acara"
          title="Satu platform untuk seluruh momen perayaan Anda."
          description="Dari pernikahan intim hingga gala perusahaan—setiap kategori disiapkan dengan struktur informasi yang relevan dan tampilan yang tetap elegan."
        />

        <RevealGroup
          className="mt-10 grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4"
          stagger={0.05}
        >
          {INVITATION_CATEGORIES.map((category) => (
            <RevealItem key={category.slug}>
              <Link
                href={`/templates?category=${category.slug}`}
                className="group block h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <Card
                  variant="default"
                  padding="sm"
                  interactive
                  className="flex h-full flex-col justify-between gap-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex size-10 items-center justify-center rounded-md border border-accent-border bg-accent-soft text-accent transition-colors duration-200 group-hover:bg-accent group-hover:text-accent-foreground motion-reduce:transition-none">
                      <CategoryIcon slug={category.slug} className="size-5" />
                    </span>
                    <ArrowUpRight
                      className="size-4 text-muted-foreground opacity-60 transition-[transform,opacity,color] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent group-hover:opacity-100 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-foreground sm:text-base">
                      {category.label}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {category.description}
                    </p>
                  </div>
                </Card>
              </Link>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  );
}
