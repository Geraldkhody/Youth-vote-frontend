import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useRankings } from '../../hooks/useRankings'
import { useVotingStatus } from '../../hooks/useVotingStatus'
import { PublicHeader } from '../../components/PublicHeader/PublicHeader'
import { VotingBanner } from '../../components/VotingBanner/VotingBanner'
import { Card } from '../../components/ui/Card/Card'
import { Button } from '../../components/ui/Button/Button'
import { formatGmt } from '../../utils/formatDateTime'
import type { RankingCategory, RankingNominee, RankingsResponse } from '../../api/client'
import styles from './RankingsPage.module.css'

const HIGHLIGHT_MS = 1_500
const NUMBER_FORMAT = new Intl.NumberFormat('en-US')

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

// Every nominee code -> its vote count, for every nominee the server
// actually sent a "votes" field for. Used only to diff between refreshes
// for the row-changed highlight -- never to compute or display a count
// the server didn't send.
function votesByCode(data: RankingsResponse | null): Map<string, number> | null {
  if (!data?.visible || !data.show_counts) return null
  const map = new Map<string, number>()
  for (const category of data.categories) {
    for (const nominee of category.nominees) {
      if (nominee.votes !== undefined) map.set(nominee.code, nominee.votes)
    }
  }
  return map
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

// Decorative only: width is this nominee's share of the category's highest
// vote count. Never shown without the number alongside it.
function VoteBar({ votes, maxVotes }: { votes: number; maxVotes: number }) {
  const percent = maxVotes > 0 ? Math.round((votes / maxVotes) * 100) : 0
  return (
    <span className={styles.voteBarTrack} aria-hidden="true">
      <span className={styles.voteBarFill} style={{ width: `${percent}%` }} />
    </span>
  )
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Text labels carry the meaning for a standing bar -- the bar itself is
// aria-hidden. Never the level number or a percentage, only these fixed
// phrases, so the page can't be made to leak a vote count through wording.
function labelForLevel(level: number): string {
  if (level >= 20) return 'Leading'
  if (level >= 17) return 'Very close to the leader'
  if (level >= 12) return 'Close behind'
  if (level >= 6) return 'Behind'
  return 'Far behind'
}

// Decorative only: width is level/20, in fixed steps from the server --
// never an exact ratio, and never a number rendered as text, title or
// aria-label. The label beside it carries the meaning for assistive tech.
function StandingBar({ level }: { level: number }) {
  const percent = (level / 20) * 100
  const animated = !prefersReducedMotion()
  return (
    <span className={styles.standingCell}>
      <span className={styles.standingBarTrack} aria-hidden="true">
        <span
          className={`${styles.standingBarFill} ${animated ? styles.standingBarAnimated : ''}`}
          style={{ width: `${percent}%` }}
        />
      </span>
      <span className={styles.standingLabel}>{labelForLevel(level)}</span>
    </span>
  )
}

function NomineeRow({
  nominee,
  tied,
  query,
  showCounts,
  showLevels,
  categoryLevelsReady,
  maxVotes,
  highlighted,
}: {
  nominee: RankingNominee
  tied: boolean
  query: string
  showCounts: boolean
  showLevels: boolean
  categoryLevelsReady: boolean
  maxVotes: number
  highlighted: boolean
}) {
  // The server is the only source of truth for whether a count exists --
  // a nominee missing "votes" shows no count even when show_counts is true.
  const hasVotes = showCounts && nominee.votes !== undefined
  // An exact count always wins -- a nominee with "votes" keeps its exact
  // bar and number and never also gets a standing bar.
  const hasStandingBar = !hasVotes && showLevels && categoryLevelsReady && nominee.level !== undefined

  return (
    <li
      className={`${styles.nomineeRow} ${highlighted ? styles.highlightRow : ''}`}
      data-highlighted={highlighted || undefined}
    >
      <RankBadge rank={nominee.rank} tied={tied} />
      <span className={styles.initials} aria-hidden="true">
        {initialsFor(nominee.full_name)}
      </span>
      <span className={styles.name}>
        {highlight(nominee.full_name, query)}
        {hasStandingBar && <StandingBar level={nominee.level!} />}
      </span>
      <span className={styles.metaGroup}>
        {hasVotes && (
          <span className={styles.votesCell}>
            <span className={styles.votesNumber}>
              {NUMBER_FORMAT.format(nominee.votes!)} {nominee.votes === 1 ? 'vote' : 'votes'}
            </span>
            <VoteBar votes={nominee.votes!} maxVotes={maxVotes} />
          </span>
        )}
        <span className={styles.codeGroup}>
          <span className={styles.codePill}>{highlight(nominee.code, query)}</span>
          <CopyCodeButton code={nominee.code} />
        </span>
      </span>
    </li>
  )
}

function CategoryCard({
  category,
  open,
  query,
  showCounts,
  showLevels,
  highlightedCodes,
  onToggle,
}: {
  category: RankingCategory
  open: boolean
  query: string
  showCounts: boolean
  showLevels: boolean
  highlightedCodes: Set<string>
  onToggle: () => void
}) {
  const ties = tiedRanks(category)
  const buttonId = `category-button-${category.id}`
  const panelId = `category-panel-${category.id}`
  const count = category.nominees.length
  const maxVotes = Math.max(0, ...category.nominees.map((nominee) => nominee.votes ?? 0))
  const categoryLevelsReady = category.levels_ready ?? false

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
          {showLevels && !categoryLevelsReady && (
            <p className={styles.notReadyNote}>Standing bars appear once voting is under way.</p>
          )}
          {count === 0 ? (
            <p className="page-message">No nominees yet.</p>
          ) : (
            <ol className={styles.nomineeList}>
              {category.nominees.map((nominee) => (
                <NomineeRow
                  key={nominee.code}
                  nominee={nominee}
                  tied={ties.has(nominee.rank)}
                  query={query}
                  showCounts={showCounts}
                  showLevels={showLevels}
                  categoryLevelsReady={categoryLevelsReady}
                  maxVotes={maxVotes}
                  highlighted={highlightedCodes.has(nominee.code)}
                />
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
  const showCounts = data?.visible ? data.show_counts : false
  const showLevels = data?.visible ? data.show_levels : false

  // Highlights a nominee's row for 1.5s when its vote count changes
  // between refreshes. Comparing against the PREVIOUS render's counts
  // (not recomputing anything) -- never a reason to show a number the
  // server didn't send.
  const previousVotesRef = useRef<Map<string, number> | null>(null)
  const [highlightedCodes, setHighlightedCodes] = useState<Set<string>>(new Set())
  const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const nextVotes = votesByCode(data)
    const previousVotes = previousVotesRef.current
    previousVotesRef.current = nextVotes

    if (!nextVotes || !previousVotes) return

    // The CSS animation is already a no-op under reduced motion (the
    // project's global rule zeroes every animation/transition duration),
    // but skipping the state change entirely here means a reduced-motion
    // visitor never gets a changed `data-highlighted` row at all.
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return

    const changed = new Set<string>()
    for (const [code, votes] of nextVotes) {
      const before = previousVotes.get(code)
      if (before !== undefined && before !== votes) changed.add(code)
    }
    if (changed.size > 0) {
      setHighlightedCodes(changed)
      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current)
      highlightTimeoutRef.current = setTimeout(() => setHighlightedCodes(new Set()), HIGHLIGHT_MS)
    }
  }, [data])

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
            {showCounts && (
              <p className={styles.countsNote}>Vote counts are live and unofficial until the results are announced.</p>
            )}
            {showLevels && (
              <p className={styles.standingLegend}>
                Bars show how close each nominee is to the leader. A full bar is the leader.
              </p>
            )}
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
                    showCounts={showCounts}
                    showLevels={showLevels}
                    highlightedCodes={highlightedCodes}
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
