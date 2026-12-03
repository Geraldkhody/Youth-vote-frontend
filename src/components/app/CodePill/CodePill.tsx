import { cn } from '@/lib/utils'

type CodePillProps = {
  code: string
  className?: string
}

// A nominee code (e.g. "B47") in a bordered monospace pill.
export function CodePill({ code, className }: CodePillProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border border-border px-2 py-0.5 font-mono text-sm',
        className
      )}
    >
      {code}
    </span>
  )
}
