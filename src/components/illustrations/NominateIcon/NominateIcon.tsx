import { cn } from '@/lib/utils'

type NominateIconProps = {
  className?: string
}

// Step icon: a hand filling in a nomination form. `size-8` (32px) is the
// default so it can't grow to fill its container; pass `className` to
// override.
export function NominateIcon({ className }: NominateIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      role="img"
      aria-label="Nominate someone icon"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('size-8', className)}
    >
      <rect x="8" y="6" width="28" height="36" rx="3" className="fill-primary/15 stroke-primary" strokeWidth="2" />
      <line x1="14" y1="16" x2="30" y2="16" className="stroke-primary" strokeWidth="2" strokeLinecap="round" />
      <line x1="14" y1="23" x2="30" y2="23" className="stroke-primary" strokeWidth="2" strokeLinecap="round" />
      <path d="M14 30h8" className="stroke-primary" strokeWidth="2" strokeLinecap="round" />
      <path d="M28 28l8 2-2 8-8-2z" className="fill-highlight" />
    </svg>
  )
}
