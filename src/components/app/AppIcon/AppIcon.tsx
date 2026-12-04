import type { AriaAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type AppIconSize = 'sm' | 'md' | 'lg'

// sm = 16px (beside text, in buttons/badges/nav)
// md = 20px (inside a tinted circle — stat card / alert icons)
// lg = 32px (full-page empty/error states)
const SIZE_CLASSES: Record<AppIconSize, string> = {
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-8',
}

type AppIconProps = {
  /** The lucide-react icon component to render, e.g. `icon={Menu}`. */
  icon: LucideIcon
  size?: AppIconSize
  className?: string
  'aria-hidden'?: AriaAttributes['aria-hidden']
  'aria-label'?: string
  role?: string
}

// Thin wrapper around a lucide-react icon that always applies a fixed
// size class, so an icon can never grow to fill its container (the root
// cause of oversized icons across the app — an SVG with no explicit size
// happily fills whatever box it's put in). Defaults to decorative
// (aria-hidden="true"); pass aria-hidden={false} plus an aria-label or
// role for a meaningful icon (e.g. a status spinner).
export function AppIcon({ icon: Icon, size = 'sm', className, ...props }: AppIconProps) {
  return <Icon aria-hidden="true" className={cn(SIZE_CLASSES[size], className)} {...props} />
}
