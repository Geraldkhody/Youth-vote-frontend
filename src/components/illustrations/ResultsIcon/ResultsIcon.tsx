import { cn } from '@/lib/utils'

type ResultsIconProps = {
  className?: string
}

// Feature icon: a bar chart, for results published after voting closes.
// `size-8` (32px) is the default so it can't grow to fill its container;
// pass `className` to override.
export function ResultsIcon({ className }: ResultsIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      role="img"
      aria-label="Results published after voting closes icon"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('size-8', className)}
    >
      <rect x="6" y="36" width="36" height="3" rx="1.5" className="fill-primary" />
      <rect x="10" y="22" width="7" height="12" rx="1.5" className="fill-primary/15 stroke-primary" strokeWidth="2" />
      <rect x="21" y="14" width="7" height="20" rx="1.5" className="fill-highlight/20 stroke-highlight" strokeWidth="2" />
      <rect x="32" y="8" width="7" height="26" rx="1.5" className="fill-primary/15 stroke-primary" strokeWidth="2" />
    </svg>
  )
}
