import { cn } from "@/lib/cn";

export const Skeleton = ({ className }: { className?: string }) => (
  <span aria-hidden className={cn("block animate-pulse rounded-card bg-ui-bg", className)} />
);

/** A few lines of placeholder text. */
export const SkeletonText = ({ lines = 3, className }: { lines?: number; className?: string }) => (
  <span className={cn("block space-y-2", className)}>
    {Array.from({ length: lines }).map((_, index) => (
      <Skeleton key={index} className={cn("h-3", index === lines - 1 ? "w-2/3" : "w-full")} />
    ))}
  </span>
);

/** Keeps the table footprint stable while the rows load. */
export const TableSkeleton = ({
  rows = 6,
  cols = 5,
  className,
}: {
  rows?: number;
  cols?: number;
  className?: string;
}) => (
  <div role="status" aria-label="Loading" className={cn("divide-y divide-ui-border", className)}>
    <span className="sr-only">Loading…</span>
    {Array.from({ length: rows }).map((_, row) => (
      <div key={row} className="flex items-center gap-4 px-4 py-3">
        {Array.from({ length: cols }).map((_, col) => (
          <Skeleton key={col} className={cn("h-4", col === 0 ? "w-40" : col === cols - 1 ? "ml-auto w-16" : "w-24")} />
        ))}
      </div>
    ))}
  </div>
);
