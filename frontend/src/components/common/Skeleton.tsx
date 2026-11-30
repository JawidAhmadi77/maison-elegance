// Quiet loading placeholders in the palette of the site.
export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse bg-ivory/5 ${className}`} />;
}

export function MenuSkeleton() {
  return (
    <div className="grid gap-10 sm:grid-cols-2" aria-label="Loading the menu">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex gap-5">
          <SkeletonBlock className="h-28 w-28 shrink-0" />
          <div className="flex-1 space-y-3 py-1">
            <SkeletonBlock className="h-4 w-2/3" />
            <SkeletonBlock className="h-3 w-full" />
            <SkeletonBlock className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-8 md:grid-cols-3" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-4">
          <SkeletonBlock className="aspect-[4/3] w-full" />
          <SkeletonBlock className="h-4 w-1/2" />
          <SkeletonBlock className="h-3 w-3/4" />
        </div>
      ))}
    </div>
  );
}
