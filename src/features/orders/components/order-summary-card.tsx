import { Eye, Info, RefreshCw } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatRupiah } from "@/lib/format";
import type { ServicePackage } from "@/types/order";
import type { DemoTemplate } from "@/types/template";

interface OrderSummaryCardProps {
  template: DemoTemplate | undefined;
  selectedPackage: ServicePackage | undefined;
}

export function OrderSummaryCard({
  template,
  selectedPackage,
}: OrderSummaryCardProps) {
  const basePrice = template?.demoPrice ?? 0;
  const packagePrice = selectedPackage?.additionalPrice ?? 0;
  const estimatedTotal = basePrice + packagePrice;

  return (
    <Card variant="elevated" padding="lg" className="space-y-5">
      <CardHeader className="flex-row items-center justify-between gap-2">
        <CardTitle editorial>Ringkasan Pesanan</CardTitle>
        <Badge variant="outline" size="sm">
          Data Demo
        </Badge>
      </CardHeader>

      <CardContent className="mt-0 space-y-5">
        {template ? (
          <div className="flex items-start gap-3.5 rounded-lg border border-border bg-surface-subtle p-3.5">
            <div className="h-20 w-16 shrink-0 overflow-hidden rounded-sm border border-border bg-surface">
              <Image
                src={template.previewImage}
                alt={template.previewAlt}
                width={80}
                height={100}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <Badge variant="solid" size="sm">
                {template.categoryLabel}
              </Badge>
              <p className="mt-1.5 truncate font-serif text-xl font-medium text-foreground">
                {template.name}
              </p>
              <p className="text-xs text-muted-foreground">{template.style}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                <Link
                  href={`/templates/${template.slug}/demo`}
                  className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                >
                  <Eye className="size-3" aria-hidden="true" />
                  Demo
                </Link>
                <Link
                  href="/templates"
                  className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                >
                  <RefreshCw className="size-3" aria-hidden="true" />
                  Ganti
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-border-strong bg-surface-subtle p-4 text-center text-xs text-muted-foreground">
            Belum ada template dipilih. Pilih template pada langkah pertama atau
            kembali ke{" "}
            <Link
              href="/templates"
              className="font-medium text-accent underline-offset-4 hover:underline"
            >
              katalog template
            </Link>
            .
          </div>
        )}

        {/* Cost Breakdown */}
        <dl className="space-y-2.5 border-t border-border pt-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Template (harga demo)</dt>
            <dd className="font-medium text-foreground">
              {template ? formatRupiah(basePrice) : "—"}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">
              Paket {selectedPackage?.name ?? "—"}
            </dt>
            <dd className="font-medium text-foreground">
              {packagePrice === 0
                ? "Termasuk"
                : `+ ${formatRupiah(packagePrice)}`}
            </dd>
          </div>

          <div className="flex items-baseline justify-between gap-2 border-t border-border pt-3">
            <dt className="font-medium text-foreground">
              Estimasi Total (Demo)
            </dt>
            <dd className="font-serif text-2xl font-semibold text-foreground">
              {template ? formatRupiah(estimatedTotal) : "—"}
            </dd>
          </div>
        </dl>

        <div className="flex items-start gap-2.5 rounded-md border border-border bg-surface-subtle p-3 text-xs leading-relaxed text-muted-foreground">
          <Info
            className="mt-0.5 size-3.5 shrink-0 text-accent"
            aria-hidden="true"
          />
          <span>
            Simulasi pratinjau pemesanan frontend. Tidak ada transaksi
            pembayaran sungguhan dan data belum disimpan permanen ke database.
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
