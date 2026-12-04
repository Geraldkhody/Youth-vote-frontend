import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { AppIcon } from '@/components/app/AppIcon/AppIcon'

type EmptyStateProps = {
  message: string
  icon?: LucideIcon
  className?: string
}

// A centred "nothing here" message. Use inside a table's empty slot, or
// standing alone on a page/section with no data yet.
export function EmptyState({ message, icon: Icon, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center gap-2 py-8 text-center text-muted-foreground', className)}>
      {Icon && <AppIcon icon={Icon} size="lg" />}
      <p className="text-sm">{message}</p>
    </div>
  )
}
