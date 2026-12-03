import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type PageContainerProps = {
  variant?: 'public' | 'admin' | 'narrow'
  children: ReactNode
  className?: string
}

const MAX_WIDTH: Record<NonNullable<PageContainerProps['variant']>, string> = {
  public: 'max-w-[1100px]',
  admin: 'max-w-[1200px]',
  narrow: 'max-w-[480px]',
}

// A centred max-width wrapper with responsive padding. `public` (~1100px)
// and `admin` (~1200px) wrap most pages; `narrow` (~480px) is for a single
// form, e.g. a nomination or login form.
export function PageContainer({ variant = 'public', children, className }: PageContainerProps) {
  return (
    <div className={cn('mx-auto w-full px-4 sm:px-6 lg:px-8', MAX_WIDTH[variant], className)}>
      {children}
    </div>
  )
}
