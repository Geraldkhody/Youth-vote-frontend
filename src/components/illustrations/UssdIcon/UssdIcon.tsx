import { cn } from '@/lib/utils'

type UssdIconProps = {
  className?: string
}

// Feature icon: a phone with signal bars, no wifi symbol, for USSD
// without internet. `size-8` (32px) is the default so it can't grow to
// fill its container; pass `className` to override.
export function UssdIcon({ className }: UssdIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      role="img"
      aria-label="Works by USSD without internet icon"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('size-8', className)}
    >
      <rect x="15" y="4" width="18" height="34" rx="4" className="fill-primary/15 stroke-primary" strokeWidth="2" />
      <circle cx="24" cy="32" r="2" className="fill-primary" />
      <path d="M12 16a17 17 0 0 1 24 0" className="stroke-highlight" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M17 20a10 10 0 0 1 14 0" className="stroke-highlight" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  )
}
