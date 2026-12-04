import { AlertCircleIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { AppIcon } from '@/components/app/AppIcon/AppIcon'

type ErrorStateProps = {
  message: string
  onRetry?: () => void
  className?: string
}

// A centred error message with an optional Retry button. Use wherever a
// fetch or an action failed and the person needs to try again.
export function ErrorState({ message, onRetry, className }: ErrorStateProps) {
  return (
    <div className={cn('flex flex-col items-center gap-3 py-8 text-center', className)}>
      <AppIcon icon={AlertCircleIcon} size="lg" className="text-destructive" />
      <p role="alert" className="text-sm text-muted-foreground">
        {message}
      </p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  )
}
