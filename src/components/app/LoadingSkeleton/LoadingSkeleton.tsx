import { Skeleton } from '@/components/ui/skeleton'

type LoadingSkeletonProps = {
  preset: 'card' | 'list' | 'table'
  /** Number of rows for the "list" and "table" presets. */
  count?: number
}

// Preset skeleton layouts for the three shapes content most often loads
// into: a card, a list of rows, or a table's rows. Prefer these over a
// one-off Skeleton layout.
export function LoadingSkeleton({ preset, count = 3 }: LoadingSkeletonProps) {
  if (preset === 'card') {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    )
  }

  if (preset === 'list') {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: count }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="h-8 w-full" />
      ))}
    </div>
  )
}
