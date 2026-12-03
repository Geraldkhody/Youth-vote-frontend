import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type SectionHeaderProps = {
  eyebrow: string
  heading: ReactNode
  support?: ReactNode
  /** Heading level to render, so page heading order stays correct. */
  level?: 2 | 3 | 4
  align?: 'left' | 'center'
  className?: string
}

// A public-facing section intro: a small eyebrow (sentence case, not
// uppercase), a heading at the given level, and an optional supporting
// line. Pass `level` to match the surrounding page's heading order —
// this component never assumes it's an h2.
export function SectionHeader({ eyebrow, heading, support, level = 2, align = 'center', className }: SectionHeaderProps) {
  const Heading = `h${level}` as 'h2' | 'h3' | 'h4'

  return (
    <div className={cn('flex flex-col gap-2', align === 'center' && 'items-center text-center', className)}>
      <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>
      <Heading className="text-2xl font-semibold text-foreground">{heading}</Heading>
      {support && <p className="text-muted-foreground">{support}</p>}
    </div>
  )
}
