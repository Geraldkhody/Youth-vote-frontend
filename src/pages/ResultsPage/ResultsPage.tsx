import { Card, CardContent } from '@/components/ui/card'
import { PageContainer } from '@/components/app/PageContainer/PageContainer'
import { PageBand } from '@/components/app/PageBand/PageBand'
import { usePageTitle } from '../../hooks/usePageTitle'

// There is no results/rankings endpoint yet, so this page never shows a
// number, a ranking or a "winner" -- just the honest status.
export function ResultsPage() {
  usePageTitle('Results')

  return (
    <>
      <PageBand title="Results" containerVariant="narrow" />
      <section className="bg-tint py-12 md:py-20">
        <PageContainer variant="narrow">
          <Card>
            <CardContent className="p-6">
              <p className="text-muted-foreground">Results will be published after voting closes.</p>
            </CardContent>
          </Card>
        </PageContainer>
      </section>
    </>
  )
}
