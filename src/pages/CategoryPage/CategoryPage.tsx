import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { PageContainer } from '@/components/app/PageContainer/PageContainer'
import { EmptyState } from '@/components/app/EmptyState/EmptyState'
import { ErrorState } from '@/components/app/ErrorState/ErrorState'
import { NomineeAvatar } from '@/components/app/NomineeAvatar/NomineeAvatar'
import { CodePill } from '@/components/app/CodePill/CodePill'
import { CopyButton } from '@/components/app/CopyButton/CopyButton'
import { VotingBanner } from '../../components/VotingBanner/VotingBanner'
import { getNominees, ApiError, type NomineeSummary } from '../../api/client'
import { useCategories } from '../../hooks/useCategories'
import { useVotingStatus } from '../../hooks/useVotingStatus'
import { usePageTitle } from '../../hooks/usePageTitle'

export function CategoryPage() {
  const { id } = useParams<{ id: string }>()
  const categoryId = Number(id)
  const { categories, loading: categoriesLoading } = useCategories()
  const { status, loading: statusLoading, error: statusError } = useVotingStatus()
  const [nominees, setNominees] = useState<NomineeSummary[]>([])
  const [nomineesLoading, setNomineesLoading] = useState(true)
  const [nomineesError, setNomineesError] = useState<string | null>(null)

  const category = categories.find((c) => c.id === categoryId)

  useEffect(() => {
    setNomineesLoading(true)
    setNomineesError(null)
    getNominees(categoryId)
      .then(setNominees)
      .catch((err) => setNomineesError(err instanceof ApiError ? err.message : 'Failed to load nominees.'))
      .finally(() => setNomineesLoading(false))
  }, [categoryId])

  usePageTitle(category ? category.name : 'Category')

  if (!categoriesLoading && !category) {
    return (
      <PageContainer variant="narrow" className="flex flex-col items-center gap-4 py-12 text-center md:py-20">
        <h1 className="text-3xl font-semibold text-foreground">Category not found</h1>
        <p className="text-muted-foreground">We couldn&apos;t find that category.</p>
        <Link to="/categories" className="font-medium text-primary hover:underline">
          Back to categories
        </Link>
      </PageContainer>
    )
  }

  return (
    <PageContainer className="flex flex-col gap-6 py-12 md:py-20">
      <h1 className="text-4xl font-semibold tracking-tight text-foreground md:text-5xl">{category?.name ?? '…'}</h1>
      {category?.description && <p className="max-w-[640px] text-muted-foreground">{category.description}</p>}
      <p className="text-sm text-muted-foreground">
        {statusLoading || !status ? 'Each vote has a fee.' : `Each vote costs ${status.vote_fee_display}.`}
      </p>
      <VotingBanner status={status} loading={statusLoading} error={statusError} />

      {nomineesLoading && <p className="text-muted-foreground">Loading nominees…</p>}
      {!nomineesLoading && nomineesError && <ErrorState message={nomineesError} />}
      {!nomineesLoading && !nomineesError && nominees.length === 0 && (
        <EmptyState message="No approved nominees yet for this category." />
      )}
      {!nomineesLoading && !nomineesError && nominees.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {nominees.map((nominee) => (
            <div key={nominee.id} className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
              <NomineeAvatar name={nominee.full_name} />
              <div className="flex flex-1 flex-col gap-1">
                <span className="font-medium text-foreground">{nominee.full_name}</span>
                <div className="flex items-center gap-2">
                  <CodePill code={nominee.code} />
                  <CopyButton text={nominee.code} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!nomineesLoading && !nomineesError && nominees.length === 0 && (
        <Button asChild variant="secondary" className="self-start">
          <Link to="/nominate">Nominate someone</Link>
        </Button>
      )}
    </PageContainer>
  )
}
