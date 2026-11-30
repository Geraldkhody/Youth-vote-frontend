import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useRankings } from '../../hooks/useRankings'
import { useVotingStatus } from '../../hooks/useVotingStatus'
import { PublicHeader } from '../../components/PublicHeader/PublicHeader'
import { VotingBanner } from '../../components/VotingBanner/VotingBanner'
import { Card } from '../../components/ui/Card/Card'
import { Button } from '../../components/ui/Button/Button'
import { formatGmt } from '../../utils/formatDateTime'
import type { RankingCategory, RankingNominee } from '../../api/client'
import styles from './RankingsPage.module.css'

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

function nomineeMatches(nominee: RankingNominee, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return nominee.full_name.toLowerCase().includes(q) || nominee.code.toLowerCase().includes(q)
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Wraps every case-insensitive match of `query` in `text` with <mark><strong>
// so a match is visible by more than colour alone, for the search highlight.
function highlight(text: string, query: string): ReactNode {
  const q = query.trim()
  if (!q) return text
  const parts = text.split(new RegExp(`(${escapeRegExp(q)})`, 'gi'))
  return parts.map((part, index) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark key={index}>
        <strong>{part}</strong>
      </mark>
    ) : (
      part
    ),
  )
}

function RankBadge({ rank, tied }: { rank: number; tied: boolean }) {
  const medal = rank === 1 ? styles.gold : rank === 2 ? styles.silver : rank === 3 ? styles.bronze : ''
  return (
    <span className={styles.rankWrap}>
      <span className={`${styles.rankBadge} ${medal}`} role="img" aria-label={`Rank ${rank}${tied ? ', tied' : ''}`}>
        {rank}
      </span>
      {tied && <span className={styles.tiedLabel}>tied</span>}
    </span>
  )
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
    <button type="button" className={styles.copyButton} onClick={handleCopy} aria-live="polite">
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

function NomineeRow({ nominee, tied, query }: { nominee: RankingNominee; tied: boolean; query: string }) {
  return (
    <li className={styles.nomineeRow}>
      <RankBadge rank={nominee.rank} tied={tied} />
      <span className={styles.initials} aria-hidden="true">
        {initialsFor(nominee.full_name)}
      </span>
      <span className={styles.name}>{highlight(nominee.full_name, query)}</span>
      <span className={styles.codeGroup}>
        <span className={styles.codePill}>{highlight(nominee.code, query)}</span>
        <CopyCodeButton code={nominee.code} />
      </span>
    </li>
  )
}

function CategoryCard({
  category,
  open,
  query,
  onToggle,
}: {
  category: RankingCategory
  open: boolean
  query: string
  onToggle: () => void
}) {
  const ties = tiedRanks(category)
  const buttonId = `category-button-${category.id}`
  const panelId = `category-panel-${category.id}`
  const count = category.nominees.length

  return (
    <div className={styles.card} id={`category-${category.id}`}>
      <button
        type="button"
        id={buttonId}
        className={styles.cardHeader}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <h2 className={styles.cardName}>{highlight(category.name, query)}</h2>
        <span className={styles.cardCount}>
          {count} {count === 1 ? 'nominee' : 'nominees'}
        </span>
        <span className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`} aria-hidden="true">
          &#9660;
        </span>
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        aria-hidden={!open}
        inert={!open}
        className={`${styles.panel} ${open ? styles.panelOpen : ''}`}
      >
        <div className={styles.panelInner}>
          {count === 0 ? (
            <p className="page-message">No nominees yet.</p>
          ) : (
            <ol className={styles.nomineeList}>
              {category.nominees.map((nominee) => (
                <NomineeRow key={nominee.code} nominee={nominee} tied={ties.has(nominee.rank)} query={query} />
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  )
}

function CategorySkeleton() {
  return (
    <div className={`${styles.card} ${styles.skeletonCard}`} aria-hidden="true">
      <div className={styles.skeletonHeader}>
        <span className={styles.skeletonBar} style={{ width: '40%' }} />
        <span className={styles.skeletonBar} style={{ width: '20%' }} />
      </div>
    </div>
  )
}

export function RankingsPage() {
  const { status, loading: statusLoading, error: statusError } = useVotingStatus()
  const { data, loading, error, refreshFailed, refresh, retry } = useRankings()
  const [openIds, setOpenIds] = useState<Record<number, boolean>>({})
  const [query, setQuery] = useState('')
  const appliedHash = useRef(false)

  const categories = useMemo(() => (data?.visible ? data.categories : []), [data])

  // Deep link: #category-<id> in the URL opens and scrolls to that
  // category once, on the first render that has data. Runs only once --
  // never re-triggered by a later refresh, so it can't fight a scroll
  // position the visitor has since changed by hand.
  useEffect(() => {
    if (appliedHash.current || categories.length === 0) return
    appliedHash.current = true
    const match = /^#category-(\d+)$/.exec(window.location.hash)
    if (!match) return
    const id = Number(match[1])
    if (!categories.some((category) => category.id === id)) return
    setOpenIds((prev) => ({ ...prev, [id]: true }))
    // Let the newly-opened panel paint before scrolling to it.
    requestAnimationFrame(() => {
      document.getElementById(`category-${id}`)?.scrollIntoView?.({ block: 'start' })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories])

  const trimmedQuery = query.trim()
  const isSearching = trimmedQuery.length > 0

  const visibleCategories = useMemo(() => {
    if (!isSearching) return categories
    return categories.filter((category) => category.nominees.some((nominee) => nomineeMatches(nominee, trimmedQuery)))
  }, [categories, isSearching, trimmedQuery])

  function isOpen(categoryId: number): boolean {
    return isSearching ? true : (openIds[categoryId] ?? false)
  }

  function toggleCategory(categoryId: number) {
    setOpenIds((prev) => {
      const next = { ...prev, [categoryId]: !(prev[categoryId] ?? false) }
      if (next[categoryId]) {
        window.history.replaceState(null, '', `#category-${categoryId}`)
      }
      return next
    })
  }

  function expandAll() {
    setOpenIds(Object.fromEntries(categories.map((category) => [category.id, true])))
  }

  function collapseAll() {
    setOpenIds(Object.fromEntries(categories.map((category) => [category.id, false])))
  }

  return (
    <div className={styles.page}>
      <PublicHeader />
      <section className={styles.container}>
        <h1 className={styles.heading}>Live rankings</h1>

        {loading && (
          <div className={styles.categoryList}>
            <CategorySkeleton />
            <CategorySkeleton />
            <CategorySkeleton />
          </div>
        )}

        {!loading && error && (
          <Card className={styles.messageCard}>
            <p className="page-message">We couldn&apos;t load the rankings right now.</p>
            <Button variant="secondary" onClick={retry}>
              Retry
            </Button>
          </Card>
        )}

        {!loading && !error && data && !data.visible && (
          <Card className={styles.messageCard}>
            <p className="page-message">{data.message}</p>
          </Card>
        )}

        {!loading && !error && data && data.visible && (
          <>
            <VotingBanner status={status} loading={statusLoading} error={statusError} />
            <p className={styles.note}>
              Rankings update every few minutes and are unofficial until the results are announced.
            </p>

            <div className={styles.toolbar}>
              <div className={styles.toolbarActions}>
                <Button variant="secondary" className="btn-sm" onClick={expandAll} disabled={categories.length === 0}>
                  Expand all
                </Button>
                <Button variant="secondary" className="btn-sm" onClick={collapseAll} disabled={categories.length === 0}>
                  Collapse all
                </Button>
                <Button variant="secondary" className="btn-sm" onClick={refresh}>
                  Refresh
                </Button>
              </div>
              <span className={styles.updatedAt}>Updated at {formatGmt(data.generated_at)}</span>
            </div>
            {refreshFailed && <p className={styles.refreshNote}>Could not refresh. Showing the last update.</p>}

            <div className="field">
              <label htmlFor="rankings-search">Search nominee or code</label>
              <input
                id="rankings-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Jane Doe or A10"
              />
            </div>

            {categories.length === 0 ? (
              <p className="page-message">Rankings will appear here once nominees are approved.</p>
            ) : isSearching && visibleCategories.length === 0 ? (
              <p className="page-message">No matches.</p>
            ) : (
              <div className={styles.categoryList}>
                {visibleCategories.map((category) => (
                  <CategoryCard
                    key={category.id}
                    category={category}
                    open={isOpen(category.id)}
                    query={isSearching ? trimmedQuery : ''}
                    onToggle={() => toggleCategory(category.id)}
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
