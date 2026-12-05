import * as React from 'react'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'

export type DataTableColumn<T> = {
  key: string
  header: string
  cell: (row: T) => React.ReactNode
  align?: 'left' | 'right' | 'center'
  /** Label shown in the stacked mobile-card view; defaults to `header`. */
  mobileLabel?: string
  /** Wrap long content to fit the column instead of forcing the table to scroll. */
  wrap?: boolean
}

type DataTableProps<T> = {
  caption: string
  columns: DataTableColumn<T>[]
  rows: T[]
  getRowId: (row: T) => string
  loading?: boolean
  empty?: React.ReactNode
  className?: string
}

const ALIGN_CLASS: Record<'left' | 'right' | 'center', string> = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
}

// A typed data table that becomes a stack of cards under 640px (no
// horizontal scroll) instead of scrolling the table sideways. Use for any
// admin list of rows; don't rebuild table markup by hand.
export function DataTable<T>({
  caption,
  columns,
  rows,
  getRowId,
  loading = false,
  empty,
  className,
}: DataTableProps<T>) {
  return (
    <div className={cn('w-full overflow-x-auto', className)}>
      <table className="w-full caption-bottom text-sm max-sm:block">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 z-10 bg-tint max-sm:hidden">
          <tr className="border-b border-border">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={cn(
                  'h-10 px-2 align-middle font-medium whitespace-nowrap text-foreground',
                  ALIGN_CLASS[col.align ?? 'left']
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="max-sm:block">
          {loading &&
            Array.from({ length: 3 }).map((_, i) => (
              <tr key={`skeleton-${i}`} className="border-b border-border last:border-0 max-sm:mb-3 max-sm:block max-sm:rounded-lg max-sm:border max-sm:p-2">
                {columns.map((col) => (
                  <td key={col.key} className="p-2 max-sm:block">
                    <Skeleton className="h-5 w-full" />
                  </td>
                ))}
              </tr>
            ))}

          {!loading && rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="p-6 text-center max-sm:block">
                {empty}
              </td>
            </tr>
          )}

          {!loading &&
            rows.map((row) => (
              <tr
                key={getRowId(row)}
                className="border-b border-border transition-colors hover:bg-tint/50 max-sm:mb-3 max-sm:block max-sm:rounded-lg max-sm:border max-sm:p-2 max-sm:last:mb-0"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    data-label={col.mobileLabel ?? col.header}
                    className={cn(
                      'p-2 align-middle',
                      col.wrap ? 'wrap-break-word' : 'whitespace-nowrap',
                      ALIGN_CLASS[col.align ?? 'left'],
                      'max-sm:flex max-sm:items-baseline max-sm:justify-between max-sm:gap-3 max-sm:border-b max-sm:border-border max-sm:py-1.5 max-sm:text-right max-sm:whitespace-normal max-sm:last:border-0',
                      'max-sm:before:content-[attr(data-label)] max-sm:before:text-left max-sm:before:font-medium max-sm:before:text-muted-foreground'
                    )}
                  >
                    {col.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  )
}
