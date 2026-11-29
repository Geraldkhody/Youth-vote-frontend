import { useEffect, useState } from 'react'
import { useCategories } from '../../hooks/useCategories'
import { useVotingStatus } from '../../hooks/useVotingStatus'
import { getNominees, ApiError, type NomineeSummary, type Category } from '../../api/client'
import { PublicHeader } from '../../components/PublicHeader/PublicHeader'
import { VotingBanner } from '../../components/VotingBanner/VotingBanner'
import { StarIcon } from '../../components/illustrations/StarIcon/StarIcon'
import { Button } from '../../components/ui/Button/Button'
import styles from './NomineesPage.module.css'

function initialsFor(fullName: string): string {
  const words = fullName.trim().split(/\s+/)
  const first = words[0]?.[0] ?? ''
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}

function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard access can be blocked (permissions, insecure context);
      // the code is already shown on screen, so this is a soft failure.
    }
  }

  return (
    <button type="button" className={styles.copyButton} onClick={handleCopy}>
      {copied ? 'Copied' : `Copy code ${code}`}
    </button>
  )
}

export function NomineesPage() {
  const { categories, loading, error } = useCategories()
  const { status, loading: statusLoading, error: statusError } = useVotingStatus()
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [nominees, setNominees] = useState<NomineeSummary[]>([])
  const [nomineesLoading, setNomineesLoading] = useState(false)
  const [nomineesError, setNomineesError] = useState<string | null>(null)

  useEffect(() => {
    if (!selectedCategory) return
    setNomineesLoading(true)
    setNomineesError(null)
    getNominees(selectedCategory.id)
      .then(setNominees)
      .catch((err) => setNomineesError(err instanceof ApiError ? err.message : 'Failed to load nominees.'))
      .finally(() => setNomineesLoading(false))
  }, [selectedCategory])

  return (
    <div className={styles.page}>
      <PublicHeader />

      <section className={styles.container}>
        <h1 className={styles.heading}>Nominees</h1>
        <VotingBanner status={status} loading={statusLoading} error={statusError} />

        {!selectedCategory && (
          <>
            {loading && <p className="page-message">Loading categories…</p>}
            {!loading && error && (
              <p className="page-message">We couldn&apos;t load the categories right now. Please try again shortly.</p>
            )}
            {!loading && !error && categories.length === 0 && (
              <p className="page-message">Categories will be published here soon.</p>
            )}
            {!loading && !error && categories.length > 0 && (
              <div className={styles.categoryGrid}>
                {categories.map((category) => (
                  <button
                    type="button"
                    key={category.id}
                    className={styles.categoryCard}
                    onClick={() => setSelectedCategory(category)}
                  >
                    <StarIcon />
                    <h3>{category.name}</h3>
                    {category.description && <p>{category.description}</p>}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {selectedCategory && (
          <div>
            <Button variant="secondary" onClick={() => setSelectedCategory(null)}>
              ← Back to categories
            </Button>

            <h2 className={styles.selectedCategoryName}>{selectedCategory.name}</h2>

            {nomineesLoading && <p className="page-message">Loading nominees…</p>}
            {!nomineesLoading && nomineesError && <p className="page-message">{nomineesError}</p>}
            {!nomineesLoading && !nomineesError && nominees.length === 0 && (
              <p className="page-message">No approved nominees yet for this category.</p>
            )}
            {!nomineesLoading && !nomineesError && nominees.length > 0 && (
              <div className={styles.nomineeGrid}>
                {nominees.map((nominee) => (
                  <div className={styles.nomineeCard} key={nominee.id}>
                    <span className={styles.nomineeInitials} aria-hidden="true">
                      {initialsFor(nominee.full_name)}
                    </span>
                    <h3>{nominee.full_name}</h3>
                    <span className={styles.nomineeCode}>{nominee.code}</span>
                    <CopyCodeButton code={nominee.code} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
