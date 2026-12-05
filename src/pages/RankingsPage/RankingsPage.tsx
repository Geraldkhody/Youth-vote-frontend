import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PageContainer } from '@/components/app/PageContainer/PageContainer'
import { PageBand } from '@/components/app/PageBand/PageBand'
import { FormField } from '@/components/app/FormField/FormField'
import { ErrorState } from '@/components/app/ErrorState/ErrorState'
import { RankBadge } from '@/components/app/RankBadge/RankBadge'
import { NomineeAvatar } from '@/components/app/NomineeAvatar/NomineeAvatar'
import { CodePill } from '@/components/app/CodePill/CodePill'
import { CopyButton } from '@/components/app/CopyButton/CopyButton'
import { ProportionBar } from '@/components/app/ProportionBar/ProportionBar'
import { GmtTime } from '@/components/app/GmtTime/GmtTime'
import { cn } from '@/lib/utils'
import { useRankings } from '../../hooks/useRankings'
import { useVotingStatus } from '../../hooks/useVotingStatus'
import { usePageTitle } from '../../hooks/usePageTitle'
import { VotingBanner } from '../../components/VotingBanner/VotingBanner'
import type { RankingCategory, RankingNominee, RankingsResponse } from '../../api/client'

const HIGHLIGHT_MS = 1_500
const NUMBER_FORMAT = new Intl.NumberFormat('en-US')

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
      <mark key={index} className="rounded bg-highlight/40 text-inherit">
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

// The highest percent in a category -- used to pick which nominee's bar
// gets the leader (amber) colour. Zero when nobody has a percent yet, so
// no bar is coloured as leader while every share is 0%.
function maxPercent(category: RankingCategory): number {
  return Math.max(0, ...category.nominees.map((nominee) => nominee.percent ?? 0))
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function NomineeRow({
  nominee,
  tied,
  query,
  showCounts,
  showPercent,
  isLeader,
  maxVotes,
  highlighted,
}: {
  nominee: RankingNominee
  tied: boolean
  query: string
  showCounts: boolean
  showPercent: boolean
  isLeader: boolean
  maxVotes: number
  highlighted: boolean
}) {
  // The server is the only source of truth for whether a count exists --
  // a nominee missing "votes" shows no count even when show_counts is true.
  const hasVotes = showCounts && nominee.votes !== undefined
  const hasPercentBar = showPercent && nominee.percent !== undefined

  return (
    <li
      className={cn(
        'grid grid-cols-[auto_auto_1fr_auto] items-center gap-3 border-t border-border py-3 transition-colors duration-1000 first:border-t-0',
        highlighted && 'bg-warning/15',
      )}
      data-highlighted={highlighted || undefined}
    >
      <RankBadge rank={nominee.rank} tied={tied} />
      <NomineeAvatar name={nominee.full_name} />
      <span className="flex min-w-0 flex-col gap-1 text-sm wrap-break-word text-foreground">
        <span className='flex justify-between'>
          {highlight(nominee.full_name, query)}
          
          <span className="flex shrink-0 flex-wrap items-center justify-end gap-x-3 gap-y-2">
            {hasVotes && !hasPercentBar && (
              <span className="flex items-center gap-2">
                <span className="text-sm font-bold tabular-nums text-foreground">
                  {NUMBER_FORMAT.format(nominee.votes!)} {nominee.votes === 1 ? 'vote' : 'votes'}
                </span>
                <ProportionBar value={maxVotes > 0 ? nominee.votes! / maxVotes : 0} className="w-12" />
              </span>
            )}
            <span className="flex shrink-0 items-center gap-2">
              <CodePill code={highlight(nominee.code, query)} copyText={nominee.code} />
              <CopyButton text={nominee.code} className="hidden sm:inline-flex" />
            </span>
          </span>
        </span>

        {hasPercentBar && (
          <span
            className="flex items-center gap-2 font-normal"
            aria-label={`Share of votes: ${nominee.percent} percent`}
          >
            <ProportionBar
              value={nominee.percent! / 100}
              tone={isLeader ? 'leader' : 'primary'}
              track="tint"
              className="min-w-0 flex-1"
            />
            <span className="w-10 shrink-0 text-right text-xs font-semibold tabular-nums text-muted-foreground" aria-hidden="true">
              {nominee.percent}%
            </span>
            {hasVotes && (
              <span className="shrink-0 text-xs text-muted-foreground" aria-hidden="true">
                ({NUMBER_FORMAT.format(nominee.votes!)})
              </span>
            )}
          </span>
        )}
      </span>
      
    </li>
  )
}

function CategoryCard({
  category,
  open,
  query,
  showCounts,
  showPercent,
  highlightedCodes,
  onToggle,
}: {
  category: RankingCategory
  open: boolean
  query: string
  showCounts: boolean
  showPercent: boolean
  highlightedCodes: Set<string>
  onToggle: () => void
}) {
  const ties = tiedRanks(category)
  const buttonId = `category-button-${category.id}`
  const panelId = `category-panel-${category.id}`
  const count = category.nominees.length
  const maxVotes = Math.max(0, ...category.nominees.map((nominee) => nominee.votes ?? 0))
  const leaderPercent = maxPercent(category)

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm" id={`category-${category.id}`}>
      <button
        type="button"
        id={buttonId}
        className="flex min-h-11 w-full items-center justify-between gap-3 p-4 text-left focus-visible:outline-2 focus-visible:outline-ring md:p-6"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <h2 className="min-w-0 flex-1 text-base font-bold text-foreground">{highlight(category.name, query)}</h2>
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {count} {count === 1 ? 'nominee' : 'nominees'}
        </span>
        <span className={cn('shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} aria-hidden="true">
          &#9660;
        </span>
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        aria-hidden={!open}
        inert={!open}
        className={cn('grid grid-rows-[0fr] transition-[grid-template-rows]', open && 'grid-rows-[1fr]')}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="border-t border-border p-4">
            {count === 0 ? (
              <p className="text-muted-foreground">No nominees yet.</p>
            ) : (
              <ol className="flex flex-col">
                {category.nominees.map((nominee) => (
                  <NomineeRow
                    key={nominee.code}
                    nominee={nominee}
                    tied={ties.has(nominee.rank)}
                    query={query}
                    showCounts={showCounts}
                    showPercent={showPercent}
                    isLeader={leaderPercent > 0 && nominee.percent === leaderPercent}
                    maxVotes={maxVotes}
                    highlighted={highlightedCodes.has(nominee.code)}
                  />
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function CategorySkeleton() {
  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-sm" aria-hidden="true">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <span className="h-3.5 w-2/5 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
        <span className="h-3.5 w-1/5 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
      </div>
    </div>
  )
}

export function RankingsPage() {
  usePageTitle('Rankings')
  const { status, loading: statusLoading, error: statusError } = useVotingStatus()
  const { data, loading, error, refreshFailed, refresh, retry } = useRankings()
  const [openIds, setOpenIds] = useState<Record<number, boolean>>({})
  const [query, setQuery] = useState('')
  const appliedHash = useRef(false)

  const categories = useMemo(() => (data?.visible ? data.categories : []), [data])
  const showCounts = data?.visible ? data.show_counts : false
  const showPercent = data?.visible ? data.show_percent : false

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

    if (prefersReducedMotion()) return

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
    <>
      <PageBand title="Live rankings" />
      <section className="bg-tint py-12 pt-8 md:py-20 md:pt-14">
      <PageContainer className="flex flex-col gap-6">
      {loading && (
        <div className="flex flex-col gap-4">
          <CategorySkeleton />
          <CategorySkeleton />
          <CategorySkeleton />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-border bg-card p-8">
          <ErrorState message="We couldn't load the rankings right now." onRetry={retry} />
        </div>
      )}

      {!loading && !error && data && !data.visible && (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">{data.message}</p>
        </div>
      )}

      {!loading && !error && data && data.visible && (
        <>
          <VotingBanner status={status} loading={statusLoading} error={statusError} ranking={false} />
          

          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border py-3">
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={expandAll} disabled={categories.length === 0}>
                Expand all
              </Button>
              <Button variant="secondary" size="sm" onClick={collapseAll} disabled={categories.length === 0}>
                Collapse all
              </Button>
              <Button variant="secondary" size="sm" onClick={refresh}>
                Refresh
              </Button>
            </div>
            <span className="text-xs md:text-sm whitespace-nowrap text-muted-foreground">
              Updated at <GmtTime iso={data.generated_at} />
            </span>
          </div>
          {refreshFailed && <p className="text-sm text-warning">Could not refresh. Showing the last update.</p>}

          <FormField id="rankings-search" label="Search nominee or code">
            <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. Jane Doe or A10" />
          </FormField>

          {categories.length === 0 ? (
            <p className="text-muted-foreground">Rankings will appear here once nominees are approved.</p>
          ) : isSearching && visibleCategories.length === 0 ? (
            <p className="text-muted-foreground">No matches.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {/* SCORING-NOTE: rankings caption -- only when percentages are shown */}
              {/* {showPercent && <p className="text-xs text-muted-foreground">Public vote share</p>} */}
              {visibleCategories.map((category) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  open={isOpen(category.id)}
                  query={isSearching ? trimmedQuery : ''}
                  showCounts={showCounts}
                  showPercent={showPercent}
                  highlightedCodes={highlightedCodes}
                  onToggle={() => toggleCategory(category.id)}
                />
              ))}
            </div>
          )}
        </>
      )}
      </PageContainer>
      </section>
    </>
 )
}
