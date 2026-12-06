import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Info,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

import { Badge, Button, buttonVariants, Card } from "@/components/ui";
import { formatRupiah } from "@/lib/format";
import type { TemplateOrderReceipt } from "@/types/order";

interface OrderConfirmationProps {
  receipt: TemplateOrderReceipt;
  onStartNew: () => void;
}

export function OrderConfirmation({
  receipt,
  onStartNew,
}: OrderConfirmationProps) {
  const { order } = receipt;

  return (
    <Card variant="elevated" padding="lg" className="mx-auto max-w-2xl">
      <div className="flex flex-col items-center text-center">
        <span className="flex size-14 items-center justify-center rounded-full border border-success-border bg-success-soft text-success">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Badge variant="success" dot>
            Konfirmasi Pesanan (Simulasi Demo)
          </Badge>
          <Badge variant="outline">Ref: {receipt.referenceCode}</Badge>
        </div>

        <h2 className="mt-4 font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          Pesanan pratinjau berhasil dibuat.
        </h2>

        <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-muted-foreground">
          Terima kasih,{" "}
          <strong className="font-medium text-foreground">
            {order.customerName}
          </strong>
          . Berikut ringkasan pesanan template{" "}
          <strong className="font-medium text-foreground">
            {order.templateName}
          </strong>{" "}
          untuk acara Anda.
        </p>
      </div>

      {/* Explicit non-persistence notice */}
      <div className="mt-6 flex items-start gap-3 rounded-lg border border-accent-border bg-accent-soft/60 p-4 text-xs leading-relaxed text-foreground-secondary sm:text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
        <div>
          <p className="font-semibold text-foreground">
            Mode Simulasi Frontend (Belum Tersimpan Permanen)
          </p>
          <p className="mt-1">
            Ringkasan ini hanya tampil pada sesi browser saat ini dan tidak
            memproses pembayaran sungguhan. Penyimpanan database Supabase serta
            alur aktivasi Customer Dashboard akan diintegrasikan pada tahap
            selanjutnya.
          </p>
        </div>
      </div>

      {/* Order details receipt */}
      <dl className="mt-6 divide-y divide-border rounded-lg border border-border bg-surface-subtle px-5 py-2 text-sm">
        <div className="flex flex-wrap justify-between gap-2 py-3">
          <dt className="text-muted-foreground">Template Dipilih</dt>
          <dd className="font-medium text-foreground">
            {order.templateName} ({order.categoryLabel})
          </dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2 py-3">
          <dt className="text-muted-foreground">Paket Layanan</dt>
          <dd className="font-medium text-foreground">{order.packageName}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2 py-3">
          <dt className="text-muted-foreground">Judul Acara</dt>
          <dd className="font-medium text-foreground">{order.eventTitle}</dd>
        </div>
        {order.eventDate && (
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-muted-foreground">Tanggal Acara</dt>
            <dd className="font-medium text-foreground">{order.eventDate}</dd>
          </div>
        )}
        <div className="flex flex-wrap justify-between gap-2 py-3">
          <dt className="text-muted-foreground">Pemesan &amp; WhatsApp</dt>
          <dd className="font-medium text-foreground">
            {order.customerName} · {order.whatsapp}
          </dd>
        </div>
        {order.email && (
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-muted-foreground">Email</dt>
            <dd className="font-medium text-foreground">{order.email}</dd>
          </div>
        )}
        {order.notes && (
          <div className="flex flex-col gap-1 py-3">
            <dt className="text-muted-foreground">Catatan</dt>
            <dd className="text-foreground-secondary">{order.notes}</dd>
          </div>
        )}
        <div className="flex flex-wrap items-baseline justify-between gap-2 py-3.5">
          <dt className="font-semibold text-foreground">
            Estimasi Total (Harga Demo)
          </dt>
          <dd className="font-serif text-2xl font-semibold text-foreground">
            {formatRupiah(order.estimatedTotalDemoPrice)}
          </dd>
        </div>
      </dl>

      {/* Next actions */}
      <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2.5">
          <Link
            href={`/templates/${order.templateSlug}/demo`}
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            <Eye className="size-4" aria-hidden="true" />
            Lihat Demo Template
          </Link>
          <Button variant="ghost" size="md" onClick={onStartNew}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Ulangi Simulasi
          </Button>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/custom"
            className={buttonVariants({ variant: "secondary", size: "md" })}
          >
            <Sparkles className="size-4 text-accent" aria-hidden="true" />
            Desain Custom
          </Link>
          <Link
            href="/templates"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Kembali ke Katalog
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
