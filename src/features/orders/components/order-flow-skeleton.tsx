export function OrderFlowSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat formulir pemesanan" className="space-y-8">
      <div className="h-16 rounded-lg bg-surface-subtle" />
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 rounded-xl border border-border bg-surface p-6 lg:col-span-8">
          <div className="h-7 w-1/2 rounded-xs bg-muted" />
          <div className="h-10.5 rounded-md bg-muted/80" />
          <div className="h-10.5 rounded-md bg-muted/80" />
          <div className="h-10.5 rounded-md bg-muted/80" />
        </div>
        <div className="h-80 rounded-xl border border-border bg-surface p-6 lg:col-span-4" />
      </div>
    </div>
  );
}
