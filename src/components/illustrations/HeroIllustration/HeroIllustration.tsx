import { cn } from '@/lib/utils'

type HeroIllustrationProps = {
  className?: string
}

// Warm-toned hero graphic: two young people on a stage with a trophy.
// The ground/stage/people use `currentColor` so they pick up whatever text
// colour the caller sets (e.g. `text-on-deep` on the dark hero band) --
// only the trophy keeps its own `fill-highlight` tokens, since it's meant
// to read as amber regardless of surrounding text colour. The trophy's
// sparkle pulses gently, skipped under prefers-reduced-motion. `max-w-xs`
// caps its intrinsic size so it can't grow to fill its container; callers
// can still constrain it further via `className`.
export function HeroIllustration({ className }: HeroIllustrationProps) {
  return (
    <svg
      viewBox="0 0 320 240"
      role="img"
      aria-label="Illustration of young people celebrating on a stage with a trophy"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('max-w-xs', className)}
    >
      <ellipse cx="160" cy="215" rx="140" ry="16" className="fill-current opacity-15" />
      <rect x="40" y="150" width="240" height="20" rx="4" className="fill-current opacity-60" />
      <rect x="70" y="170" width="180" height="40" rx="4" className="fill-current opacity-80" />

      {/* Trophy */}
      <g transform="translate(140,70)">
        <circle
          cx="20"
          cy="-6"
          r="34"
          className="fill-highlight/30 motion-safe:animate-pulse motion-reduce:animate-none"
        />
        <path d="M4 10h32v26a16 16 0 0 1-32 0z" className="fill-highlight" />
        <rect x="12" y="52" width="16" height="10" className="fill-highlight/80" />
        <rect x="2" y="60" width="36" height="8" rx="2" className="fill-highlight/80" />
        <path d="M4 14h-10a10 10 0 0 0 10 16z" className="fill-highlight" />
        <path d="M36 14h10a10 10 0 0 1-10 16z" className="fill-highlight" />
      </g>

      {/* Person 1 */}
      <g transform="translate(90,120)">
        <circle cx="0" cy="0" r="14" className="fill-current opacity-70" />
        <path d="M-16 44c0-18 32-18 32 0z" className="fill-current opacity-80" />
        <rect x="-5" y="18" width="10" height="20" className="fill-current opacity-70" />
      </g>

      {/* Person 2, arm raised */}
      <g transform="translate(210,118)">
        <circle cx="0" cy="0" r="14" className="fill-current opacity-60" />
        <path d="M-16 46c0-18 32-18 32 0z" className="fill-current opacity-40" />
        <rect
          x="10"
          y="4"
          width="8"
          height="26"
          rx="4"
          className="fill-current opacity-60"
          transform="rotate(-35 10 4)"
        />
      </g>
    </svg>
  )
}
