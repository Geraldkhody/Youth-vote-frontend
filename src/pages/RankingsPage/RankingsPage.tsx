import { useEffect, useState } from 'react'
import { useRankings } from '../../hooks/useRankings'
import { useVotingStatus } from '../../hooks/useVotingStatus'
import { PublicHeader } from '../../components/PublicHeader/PublicHeader'
import { VotingBanner } from '../../components/VotingBanner/VotingBanner'
import { Button } from '../../components/ui/Button/Button'
import { formatGmt } from '../../utils/formatDateTime'
import type { RankingCategory } from '../../api/client'
import styles from './RankingsPage.module.css'

const WIDE_SCREEN_QUERY = '(min-width: 840px)'

function initialsFor(fullName: string): string {
  const words = fullName.trim().split(/\s+/)
  const first = words[0]?.[0] ?? ''
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}

// A rank shared by more than one nominee in the same category is a tie.
function tiedRanks(category: RankingCategory): Set<number> {
  const counts = new Map<number, number>()
  for (const nominee of category.nominees) {
    counts.set(nominee.rank, (counts.get(nominee.rank) ?? 0) + 1)
  }
  return new Set([...counts.entries()].filter(([, count]) => count > 1).map(([rank]) => rank))
}

function CategoryAccordion({
  category,
  open,
  onToggle,
}: {
  category: RankingCategory
  open: boolean
  onToggle: (open: boolean) => void
}) {
  const ties = tiedRanks(category)

  return (
    <details
      className={styles.category}
      open={open}
      onToggle={(e) => onToggle(e.currentTarget.open)}
    >
      <summary className={styles.categorySummary}>
        <span>{category.name}</span>
        <span className={styles.chevron} aria-hidden="true">
          &#9660;
        </span>
      </summary>

      {category.nominees.length === 0 ? (
        <p className="page-message">No approved nominees yet in this category.</p>
      ) : (
        <ol className={styles.nomineeList}>
          {category.nominees.map((nominee) => (
            <li className={styles.nomineeRow} key={nominee.code}>
              <span className={styles.rank}>
                #{nominee.rank}
                {ties.has(nominee.rank) && <span className={styles.tiedLabel}>tied</span>}
              </span>
              <span className={styles.initials} aria-hidden="true">
                {initialsFor(nominee.full_name)}
              </span>
              <span className={styles.name}>{nominee.full_name}</span>
              <span className={styles.code}>{nominee.code}</span>
            </li>
          ))}
        </ol>
      )}
    </details>
  )
}

export function RankingsPage() {
  const { status, loading: statusLoading, error: statusError } = useVotingStatus()
  const { data, loading, error, refreshFailed, refresh } = useRankings()
  const [openIds, setOpenIds] = useState<Record<number, boolean>>({})

  const categories = data?.visible ? data.categories : []

  useEffect(() => {
    if (categories.length === 0) return
    const wide = typeof window.matchMedia === 'function' && window.matchMedia(WIDE_SCREEN_QUERY).matches
    setOpenIds((prev) => {
      let changed = false
      const next = { ...prev }
      for (const category of categories) {
        if (!(category.id in next)) {
          next[category.id] = wide
          changed = true
        }
      }
      return changed ? next : prev
    })
    // Only seeds newly-seen categories -- never resets a category the
    // visitor has already expanded or collapsed by hand.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories])

  return (
    <div className={styles.page}>
      <PublicHeader />
      <section className={styles.container}>
        <h1 className={styles.heading}>Live rankings</h1>

        {loading && <p className="page-message">Loading rankings…</p>}

        {!loading && error && (
          <p className="page-message">We couldn&apos;t load the rankings right now. Please try again shortly.</p>
        )}

        {!loading && !error && data && !data.visible && <p className="page-message">{data.message}</p>}

        {!loading && !error && data && data.visible && (
          <>
            <VotingBanner status={status} loading={statusLoading} error={statusError} />
            <p className={styles.note}>
              Rankings update every few minutes and are unofficial until the results are announced.
            </p>

            <div className={styles.updatedRow}>
              <span>Updated at {formatGmt(data.generated_at)}</span>
              <Button variant="secondary" className="btn-sm" onClick={refresh}>
                Refresh
              </Button>
            </div>
            {refreshFailed && <p className={styles.refreshNote}>Could not refresh. Showing the last update.</p>}

            {categories.length === 0 ? (
              <p className="page-message">Rankings will appear here once nominees are approved.</p>
            ) : (
              <div className={styles.categoryList}>
                {categories.map((category) => (
                  <CategoryAccordion
                    key={category.id}
                    category={category}
                    open={openIds[category.id] ?? false}
                    onToggle={(open) => setOpenIds((prev) => ({ ...prev, [category.id]: open }))}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
