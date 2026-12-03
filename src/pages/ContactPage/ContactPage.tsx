import { PageContainer } from '@/components/app/PageContainer/PageContainer'
import { usePageTitle } from '../../hooks/usePageTitle'
import { SUPPORT_EMAIL, SUPPORT_PHONE } from '../../config'

export function ContactPage() {
  usePageTitle('Contact')

  return (
    <PageContainer className="py-12 md:py-20">
      <h1 className="mb-4 text-4xl font-semibold tracking-tight text-foreground md:text-5xl">Contact</h1>
      <p className="mb-8 max-w-[480px] text-base leading-relaxed text-muted-foreground">
        Need help with a nomination or a vote? Reach out below, or ask any committee member at your parish.
      </p>
      {(SUPPORT_PHONE || SUPPORT_EMAIL) && (
        <div className="flex max-w-[480px] flex-col gap-3">
          {SUPPORT_PHONE && (
            <a href={`tel:${SUPPORT_PHONE}`} className="text-base font-medium text-primary hover:underline">
              {SUPPORT_PHONE}
            </a>
          )}
          {SUPPORT_EMAIL && (
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-base font-medium text-primary hover:underline">
              {SUPPORT_EMAIL}
            </a>
          )}
        </div>
      )}
    </PageContainer>
  )
}
