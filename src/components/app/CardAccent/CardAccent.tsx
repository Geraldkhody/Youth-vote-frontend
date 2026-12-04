import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type CardAccentProps = {
  children: ReactNode
  className?: string
}

// Thin wrapper that adds a deliberate 3px primary-coloured top border to a
// card (category/nominee/step cards, admin stat cards). `rounded-xl` +
// `overflow-hidden` matches `Card`'s own corner radius so the wrapped card
// reads as one shape rather than two nested boxes. The 3px width is a
// documented exception to "no one-off pixel sizes" -- see docs/UI_MIGRATION.md.
export function CardAccent({ children, className }: CardAccentProps) {
  return (
    <div className={cn('overflow-hidden rounded-xl border-t-[3px] border-t-primary', className)}>{children}</div>
  )
}
