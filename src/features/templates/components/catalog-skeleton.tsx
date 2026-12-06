/**
 * Subtle loading skeleton for the template catalog while URL search params
 * hydrate inside the Next.js Suspense boundary.
 */
export function CatalogSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat katalog template" className="space-y-8">
      {/* Controls bar placeholder */}
      <div className="rounded-xl border border-border bg-surface p-5">
        <div className="grid gap-4 md:grid-cols-12">
          <div className="h-10.5 rounded-md bg-muted md:col-span-5" />
          <div className="h-10.5 rounded-md bg-muted md:col-span-4" />
          <div className="h-10.5 rounded-md bg-muted md:col-span-3" />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-8 w-24 rounded-pill bg-muted/80"
            />
          ))}
        </div>
      </div>

      {/* Cards grid placeholder */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-lg border border-border bg-surface"
          >
            <div className="aspect-[4/5] w-full bg-surface-subtle" />
            <div className="space-y-3 p-5">
              <div className="h-6 w-2/3 rounded-xs bg-muted" />
              <div className="h-4 w-full rounded-xs bg-muted/70" />
              <div className="h-12 w-full rounded-md bg-surface-subtle" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
