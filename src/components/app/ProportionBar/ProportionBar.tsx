import { cn } from '@/lib/utils'

type ProportionBarProps = {
  /** Fraction between 0 and 1; values outside that range are clamped. */
  value: number
  className?: string
}

// A purely decorative bar whose fill width is a fraction of its track.
// Never renders a number or any text — standing bars show closeness to a
// leader without a number, per frontend/CLAUDE.md, and this is what makes
// that possible. Width changes animate over 300ms, skipped entirely under
// reduced motion.
export function ProportionBar({ value, className }: ProportionBarProps) {
  const clamped = Math.min(1, Math.max(0, value))

  return (
    <div aria-hidden="true" className={cn('h-2 w-full overflow-hidden rounded-full bg-muted', className)}>
      <div
        className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
        style={{ width: `${clamped * 100}%` }}
      />
    </div>
  )
}
