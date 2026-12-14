import { Skeleton } from "@/components/ui/Skeleton";

export function AdminAuthSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto max-w-md rounded-2xl border border-espresso/15 bg-white/90 p-6 shadow-sm sm:p-8"
    >
      <Skeleton variant="text" className="h-7 w-40" />
      <Skeleton variant="text" className="mt-2 h-4 w-64" />
      <div className="mt-6 space-y-4">
        <div>
          <Skeleton variant="text" className="h-3 w-24" />
          <Skeleton variant="rounded" className="mt-1.5 h-10 w-full" />
        </div>
        <div>
          <Skeleton variant="text" className="h-3 w-20" />
          <Skeleton variant="rounded" className="mt-1.5 h-10 w-full" />
        </div>
        <Skeleton variant="rounded" className="h-11 w-full" />
      </div>
    </div>
  );
}

export function PromoCodeCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col justify-between rounded-2xl border border-espresso/15 bg-white/90 p-5 shadow-sm"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <Skeleton variant="text" className="h-6 w-28" />
            <Skeleton variant="text" className="h-4 w-24" />
          </div>
          <Skeleton variant="circular" className="h-6 w-16 shrink-0" />
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between">
            <Skeleton variant="text" className="h-3.5 w-12" />
            <Skeleton variant="text" className="h-3.5 w-14" />
          </div>
          <Skeleton variant="circular" className="mt-2 h-1.5 w-full" />
        </div>
      </div>

      <div className="mt-5 flex items-center justify-end gap-2 border-t border-espresso/10 pt-4">
        <Skeleton variant="rounded" className="h-7 w-14" />
        <Skeleton variant="rounded" className="h-7 w-20" />
      </div>
    </div>
  );
}
