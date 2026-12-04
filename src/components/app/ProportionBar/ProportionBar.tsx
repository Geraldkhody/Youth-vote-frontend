import { cn } from '@/lib/utils'

type ProportionBarProps = {
  /** Fraction between 0 and 1; values outside that range are clamped. */
  value: number
  className?: string
  /** Fill colour. "leader" highlights the category's top nominee. */
  tone?: 'primary' | 'leader'
  /** Track colour. */
  track?: 'muted' | 'tint'
}

// A purely decorative bar (aria-hidden) whose fill width is a fraction of
// its track. Renders no text itself -- any number or label belongs beside
// it, in the caller. Width changes animate over 300ms, skipped entirely
// under reduced motion.
export function ProportionBar({ value, className, tone = 'primary', track = 'muted' }: ProportionBarProps) {
  const clamped = Math.min(1, Math.max(0, value))

  return (
    <div
      aria-hidden="true"
      className={cn('h-2 w-full overflow-hidden rounded-full', track === 'tint' ? 'bg-tint' : 'bg-muted', className)}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none',
          tone === 'leader' ? 'bg-highlight' : 'bg-primary',
        )}
        style={{ width: `${clamped * 100}%` }}
      />
    </div>
  )
}
