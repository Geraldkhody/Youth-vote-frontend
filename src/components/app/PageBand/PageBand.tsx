import type { ReactNode } from 'react'
import { PageContainer } from '@/components/app/PageContainer/PageContainer'
import { cn } from '@/lib/utils'

type PageBandProps = {
  /** The page's own `<h1>` text. Omit for a non-header band (e.g. a closing
   * CTA band) that doesn't need another heading on the page. */
  title?: string
  description?: string
  containerVariant?: 'public' | 'admin' | 'narrow'
  children?: ReactNode
  className?: string
}

// Full-width bg-brand-deep band. Used at the top of a public page to hold
// its <h1> + optional description, or (without `title`) as a plain deep
// band such as HomePage's closing CTA. `children` is a slot for anything
// else that belongs in the band, e.g. a secondary CTA.
export function PageBand({ title, description, containerVariant = 'public', children, className }: PageBandProps) {
  return (
    <section className={cn('bg-brand-deep py-10 md:py-14', className)}>
      <PageContainer variant={containerVariant} className="flex flex-col items-start gap-3 text-left">
        {title && <h1 className="text-4xl font-semibold tracking-tight text-on-deep md:text-5xl">{title}</h1>}
        {description && <p className="max-w-160 text-on-deep-muted">{description}</p>}
        {children}
      </PageContainer>
    </section>
  )
}
