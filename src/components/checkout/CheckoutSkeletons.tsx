import { Skeleton } from "@/components/ui/Skeleton";

export function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col justify-between rounded-2xl border border-espresso/10 bg-white/80 p-5 shadow-sm"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <Skeleton variant="text" className="h-7 w-2/3" />
          <Skeleton variant="circular" className="h-6 w-20 shrink-0" />
        </div>
        <div className="mt-3 space-y-2">
          <Skeleton variant="text" className="h-4 w-full" />
          <Skeleton variant="text" className="h-4 w-4/5" />
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-espresso/5 pt-3">
        <Skeleton variant="text" className="h-3.5 w-16" />
        <Skeleton variant="rounded" className="h-8 w-28" />
      </div>
    </div>
  );
}

export function CheckoutPanelSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-5">
      {/* Cart item placeholders */}
      <div className="divide-y divide-espresso/10">
        {Array.from({ length: 2 }).map((_, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between gap-3 py-4"
          >
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton variant="text" className="h-4 w-32" />
              <Skeleton variant="text" className="h-3 w-16" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton variant="rounded" className="h-7 w-20" />
              <Skeleton variant="text" className="h-4 w-16" />
            </div>
          </div>
        ))}
      </div>

      {/* Promo code section placeholder */}
      <div className="border-t border-espresso/10 pt-5">
        <Skeleton variant="text" className="h-3 w-20" />
        <div className="mt-2 flex gap-2">
          <Skeleton variant="rounded" className="h-10 flex-1" />
          <Skeleton variant="rounded" className="h-10 w-20 shrink-0" />
        </div>
      </div>

      {/* Totals placeholder */}
      <div className="space-y-2.5 border-t border-espresso/10 pt-5">
        <div className="flex justify-between">
          <Skeleton variant="text" className="h-4 w-16" />
          <Skeleton variant="text" className="h-4 w-20" />
        </div>
        <div className="flex justify-between border-t border-espresso/10 pt-3">
          <Skeleton variant="text" className="h-5 w-14" />
          <Skeleton variant="text" className="h-5 w-24" />
        </div>
      </div>

      {/* Place order button placeholder */}
      <Skeleton variant="rounded" className="h-12 w-full" />
    </div>
  );
}
