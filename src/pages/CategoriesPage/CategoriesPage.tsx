import { Link } from 'react-router-dom'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PageContainer } from '@/components/app/PageContainer/PageContainer'
import { PageBand } from '@/components/app/PageBand/PageBand'
import { CardAccent } from '@/components/app/CardAccent/CardAccent'
import { EmptyState } from '@/components/app/EmptyState/EmptyState'
import { ErrorState } from '@/components/app/ErrorState/ErrorState'
import type { Category } from '../../api/client'
import { useCategories } from '../../hooks/useCategories'
import { useNomineeCount } from '../../hooks/useNomineeCount'
import { usePageTitle } from '../../hooks/usePageTitle'

function NomineeCountLabel({ categoryId }: { categoryId: number }) {
  const { count, error } = useNomineeCount(categoryId)

  if (error || count === null) {
    return <span className="text-xs text-muted-foreground">Nominees announced soon</span>
  }
  return (
    <span className="text-xs text-muted-foreground">
      {count} {count === 1 ? 'nominee' : 'nominees'}
    </span>
  )
}

function CategoryCard({ category }: { category: Category }) {
  return (
    <Link to={`/categories/${category.id}`} className="block">
      <CardAccent>
        <Card className="h-full transition-shadow hover:shadow-md">
          <CardContent className="flex flex-col gap-2 p-6">
            <h2 className="text-lg font-semibold text-foreground">{category.name}</h2>
            <p className="text-sm text-muted-foreground">
              {category.description ?? 'See approved nominees in this category.'}
            </p>
            <NomineeCountLabel categoryId={category.id} />
          </CardContent>
        </Card>
      </CardAccent>
    </Link>
  )
}

function CategorySkeleton() {
  return (
    <CardAccent>
      <Card aria-hidden="true">
        <CardContent className="flex flex-col gap-2 p-6">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-3 w-1/3" />
        </CardContent>
      </Card>
    </CardAccent>
  )
}

export function CategoriesPage() {
  usePageTitle('Categories')
  const { categories, loading, error } = useCategories()

  return (
    <>
      <PageBand title="Categories" />
      <section className="bg-tint py-12 md:py-20">
        <PageContainer className="flex flex-col gap-8">
          {loading && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <CategorySkeleton />
              <CategorySkeleton />
              <CategorySkeleton />
            </div>
          )}

          {!loading && error && (
            <ErrorState message="We couldn't load the categories right now. Please try again shortly." />
          )}

          {!loading && !error && categories.length === 0 && <EmptyState message="Categories will be published here soon." />}

          {!loading && !error && categories.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => (
                <CategoryCard key={category.id} category={category} />
              ))}
            </div>
          )}
        </PageContainer>
      </section>
    </>
  )
}
