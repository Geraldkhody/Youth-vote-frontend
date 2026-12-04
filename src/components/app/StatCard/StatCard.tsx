import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { AppIcon } from '@/components/app/AppIcon/AppIcon'

type StatCardProps = {
  label: string
  /** Printed exactly as given — never formatted, parsed or recalculated. */
  value: string
  caption?: string
  icon?: LucideIcon
  className?: string
}

// A labelled number tile (e.g. "Total votes: 1,240"). `value` is a string
// the caller has already formatted (money, counts, percentages) and is
// rendered verbatim with tabular numerals — this component never touches
// the number itself.
export function StatCard({ label, value, caption, icon: Icon, className }: StatCardProps) {
  return (
    <div className={cn('flex flex-col gap-1 rounded-lg border border-border bg-card p-4', className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{label}</p>
        {Icon && (
          <div className="flex size-10 items-center justify-center rounded-full bg-accent">
            <AppIcon icon={Icon} size="md" className="text-accent-foreground" />
          </div>
        )}
      </div>
      <p className="text-2xl font-semibold tabular-nums text-foreground">{value}</p>
      {caption && <p className="text-xs text-muted-foreground">{caption}</p>}
    </div>
  )
}
