import { cn } from '@/lib/utils'

type ReviewIconProps = {
  className?: string
}

// Step icon: a magnifying glass over a checklist, for committee review.
// `size-8` (32px) is the default so it can't grow to fill its container;
// pass `className` to override.
export function ReviewIcon({ className }: ReviewIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      role="img"
      aria-label="Committee review icon"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('size-8', className)}
    >
      <rect x="7" y="7" width="26" height="32" rx="3" className="fill-primary/15 stroke-primary" strokeWidth="2" />
      <path d="M14 17h12M14 24h12M14 31h7" className="stroke-primary" strokeWidth="2" strokeLinecap="round" />
      <circle cx="32" cy="32" r="8" className="fill-card stroke-highlight" strokeWidth="2.5" />
      <line x1="38" y1="38" x2="43" y2="43" className="stroke-highlight" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
