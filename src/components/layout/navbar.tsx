import Link from "next/link";

import { BrandMark } from "@/components/shared/brand-mark";
import { Badge, Button, buttonVariants, Container } from "@/components/ui";
import { PRIMARY_NAV_ITEMS, type NavItem } from "@/config/navigation";

import { MobileNav } from "./mobile-nav";

export interface NavbarProps {
  items?: readonly NavItem[];
}

export function Navbar({ items = PRIMARY_NAV_ITEMS }: NavbarProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95">
      <Container className="flex h-16 items-center justify-between gap-6 sm:h-18">
        <BrandMark />

        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 md:flex"
        >
          {items.map((item) =>
            item.comingSoon ? (
              <span
                key={item.label}
                aria-disabled="true"
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm text-muted-foreground"
              >
                {item.label}
                <Badge size="sm" variant="default">
                  Segera
                </Badge>
              </span>
            ) : (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-md px-3.5 py-2 text-sm font-medium text-foreground-secondary transition-colors duration-200 hover:bg-surface-subtle hover:text-foreground motion-reduce:transition-none"
              >
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <Button
            variant="ghost"
            size="sm"
            disabled
            title="Fitur autentikasi akan dibangun pada tahap berikutnya"
          >
            Masuk (Segera)
          </Button>
          <Link
            href="/templates"
            className={buttonVariants({ variant: "primary", size: "sm" })}
          >
            Buat Undangan
          </Link>
        </div>

        <MobileNav items={items} />
      </Container>
    </header>
  );
}
