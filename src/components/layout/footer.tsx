import Link from "next/link";

import { BrandMark } from "@/components/shared/brand-mark";
import { Badge, Container } from "@/components/ui";
import { INVITATION_CATEGORIES } from "@/config/categories";
import {
  FOOTER_PLATFORM_LINKS,
  FOOTER_RESOURCE_LINKS,
} from "@/config/navigation";
import { siteConfig } from "@/config/site";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-surface-subtle">
      <Container className="py-14 sm:py-16">
        <div className="grid gap-10 md:grid-cols-12 md:gap-8">
          {/* Brand column */}
          <div className="md:col-span-5 lg:col-span-4">
            <BrandMark />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              {siteConfig.description}
            </p>
            <div className="mt-5">
              <Badge variant="outline" size="sm">
                Public Preview · Data Katalog Demo
              </Badge>
            </div>
          </div>

          {/* Categories column */}
          <div className="md:col-span-3 lg:col-span-3">
            <h2 className="text-xs font-semibold tracking-[0.18em] text-foreground uppercase">
              Kategori Acara
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-muted-foreground md:grid-cols-1">
              {INVITATION_CATEGORIES.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={`/templates?category=${category.slug}`}
                    className="transition-colors hover:text-foreground"
                  >
                    {category.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform column */}
          <div className="md:col-span-2 lg:col-span-3">
            <h2 className="text-xs font-semibold tracking-[0.18em] text-foreground uppercase">
              Platform
            </h2>
            <ul className="mt-4 flex flex-col gap-2.5 text-sm">
              {FOOTER_PLATFORM_LINKS.map((item) => (
                <li key={item.label} className="flex items-center gap-2">
                  {item.comingSoon ? (
                    <>
                      <span className="text-muted-foreground">
                        {item.label}
                      </span>
                      <Badge size="sm" variant="default">
                        Segera
                      </Badge>
                    </>
                  ) : (
                    <Link
                      href={item.href}
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Information column */}
          <div className="md:col-span-2 lg:col-span-2">
            <h2 className="text-xs font-semibold tracking-[0.18em] text-foreground uppercase">
              Informasi
            </h2>
            <ul className="mt-4 flex flex-col gap-2.5 text-sm text-muted-foreground">
              {FOOTER_RESOURCE_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-foreground"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>
            © {siteConfig.copyrightYear} {siteConfig.name}. Seluruh hak cipta
            dilindungi.
          </p>
          <p>Platform Undangan Digital Premium</p>
        </div>
      </Container>
    </footer>
  );
}
