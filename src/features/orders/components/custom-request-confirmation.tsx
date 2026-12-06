import {
  ArrowRight,
  CheckCircle2,
  Info,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";

import { Badge, Button, buttonVariants, Card } from "@/components/ui";
import type { CustomRequestReceipt } from "@/types/order";

interface CustomRequestConfirmationProps {
  receipt: CustomRequestReceipt;
  onCreateAnother: () => void;
}

export function CustomRequestConfirmation({
  receipt,
  onCreateAnother,
}: CustomRequestConfirmationProps) {
  const { request } = receipt;

  return (
    <Card variant="elevated" padding="lg" className="mx-auto max-w-2xl">
      <div className="flex flex-col items-center text-center">
        <span className="flex size-14 items-center justify-center rounded-full border border-success-border bg-success-soft text-success">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Badge variant="success" dot>
            Permintaan Terkirim (Simulasi Demo)
          </Badge>
          <Badge variant="outline">Ref: {receipt.referenceCode}</Badge>
        </div>

        <h2 className="mt-4 font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          Brief desain custom berhasil dicatat.
        </h2>

        <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-muted-foreground">
          Terima kasih,{" "}
          <strong className="font-medium text-foreground">
            {request.customerName}
          </strong>
          . Berikut rangkuman brief desain custom kategori{" "}
          <strong className="font-medium text-foreground">
            {request.categoryLabel}
          </strong>{" "}
          yang telah Anda kirimkan.
        </p>
      </div>

      {/* Explicit non-persistence disclaimer */}
      <div className="mt-6 flex items-start gap-3 rounded-lg border border-accent-border bg-accent-soft/60 p-4 text-xs leading-relaxed text-foreground-secondary sm:text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
        <div>
          <p className="font-semibold text-foreground">
            Pratinjau Frontend — Belum Tersimpan ke Database
          </p>
          <p className="mt-1">
            Permintaan ini disimulasikan di sisi antarmuka dan belum tersimpan
            secara permanen maupun diteruskan ke Admin Dashboard. Integrasi
            database Supabase akan dihubungkan pada tahap berikutnya.
          </p>
        </div>
      </div>

      <dl className="mt-6 divide-y divide-border rounded-lg border border-border bg-surface-subtle px-5 py-2 text-sm">
        <div className="flex flex-wrap justify-between gap-2 py-3">
          <dt className="text-muted-foreground">Nama Pelanggan</dt>
          <dd className="font-medium text-foreground">{request.customerName}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2 py-3">
          <dt className="text-muted-foreground">Nomor WhatsApp</dt>
          <dd className="font-medium text-foreground">{request.whatsapp}</dd>
        </div>
        {request.email && (
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-muted-foreground">Email</dt>
            <dd className="font-medium text-foreground">{request.email}</dd>
          </div>
        )}
        <div className="flex flex-wrap justify-between gap-2 py-3">
          <dt className="text-muted-foreground">Kategori Acara</dt>
          <dd className="font-medium text-foreground">
            {request.categoryLabel}
          </dd>
        </div>
        {request.eventDate && (
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-muted-foreground">Tanggal Acara</dt>
            <dd className="font-medium text-foreground">{request.eventDate}</dd>
          </div>
        )}
        <div className="flex flex-col gap-1 py-3">
          <dt className="text-muted-foreground">Konsep Desain</dt>
          <dd className="leading-relaxed text-foreground">
            {request.designConcept}
          </dd>
        </div>
        {request.designReference && (
          <div className="flex flex-col gap-1 py-3">
            <dt className="text-muted-foreground">Referensi Desain</dt>
            <dd className="break-words text-foreground-secondary">
              {request.designReference}
            </dd>
          </div>
        )}
        {request.additionalNotes && (
          <div className="flex flex-col gap-1 py-3">
            <dt className="text-muted-foreground">Catatan Tambahan</dt>
            <dd className="leading-relaxed text-foreground-secondary">
              {request.additionalNotes}
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" size="md" onClick={onCreateAnother}>
          <RotateCcw className="size-4" aria-hidden="true" />
          Kirim Permintaan Baru
        </Button>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/"
            className={buttonVariants({ variant: "ghost", size: "md" })}
          >
            Ke Beranda
          </Link>
          <Link
            href="/templates"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Jelajahi Katalog Template
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
