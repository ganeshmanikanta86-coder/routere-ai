export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3 rounded-md border border-hairline bg-white p-5" aria-busy="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="flex flex-col gap-2 border-b border-hairline pb-3 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-1.5">
            <div className="h-4 w-48 animate-pulse rounded bg-sand" />
            <div className="h-3 w-72 animate-pulse rounded bg-sand-light" />
          </div>
          <div className="h-6 w-24 animate-pulse rounded bg-sand" />
        </div>
      ))}
    </div>
  );
}
