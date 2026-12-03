import { Card, CardContent } from '@/components/ui/card'
import { PageContainer } from '@/components/app/PageContainer/PageContainer'
import { usePageTitle } from '../../hooks/usePageTitle'

// There is no results/rankings endpoint yet, so this page never shows a
// number, a ranking or a "winner" -- just the honest status.
export function ResultsPage() {
  usePageTitle('Results')

  return (
    <PageContainer variant="narrow" className="py-12 md:py-20">
      <h1 className="mb-6 text-4xl font-semibold tracking-tight text-foreground md:text-5xl">Results</h1>
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground">Results will be published after voting closes.</p>
        </CardContent>
      </Card>
    </PageContainer>
  )
}
