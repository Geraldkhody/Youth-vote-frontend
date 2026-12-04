import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronDownIcon, CircleDollarSignIcon, CreditCardIcon, VoteIcon, CheckCircle2Icon, AlertTriangleIcon } from 'lucide-react'
import { AppIcon } from '@/components/app/AppIcon/AppIcon'
import { getAdminTallies, ApiError, type AdminTallies, type TallyCategory, type TallyNominee } from '../../../api/client'
import { usePageTitle } from '../../../hooks/usePageTitle'
import { PageHeader } from '@/components/app/PageHeader/PageHeader'
import { StatCard } from '@/components/app/StatCard/StatCard'
import { CardAccent } from '@/components/app/CardAccent/CardAccent'
import { StatusBadge } from '@/components/app/StatusBadge/StatusBadge'
import { RankBadge } from '@/components/app/RankBadge/RankBadge'
import { CodePill } from '@/components/app/CodePill/CodePill'
import { CopyButton } from '@/components/app/CopyButton/CopyButton'
import { ProportionBar } from '@/components/app/ProportionBar/ProportionBar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { formatGmt } from '../../../utils/formatDateTime'
import { buildCsv, downloadCsv } from '../../../utils/csv'

const AUTO_REFRESH_MS = 30_000
const HIGHLIGHT_MS = 1_500

const NUMBER_FORMAT = new Intl.NumberFormat('en-US')

const INTEGRITY_LABELS: Record<string, string> = {
  success_transactions_without_vote: 'successful payments with no matching vote',
  votes_without_success_transaction: 'votes with no successful payment',
  amount_mismatch_count: "votes where the amount paid doesn't match the quantity",
}

// --- Helpers ---

function tiedRanks(nominees: TallyNominee[]): Set<number> {
  const counts = new Map<number, number>()
  for (const nominee of nominees) {
    counts.set(nominee.rank, (counts.get(nominee.rank) ?? 0) + 1)
  }
  return new Set([...counts.entries()].filter(([, count]) => count > 1).map(([rank]) => rank))
}

// Which nominee codes changed vote counts between two loads -- used to
// give a changed row a brief highlight after a background refresh.
function changedVoteCodes(previous: AdminTallies | null, next: AdminTallies): Set<string> {
  if (!previous) return new Set()
  const previousVotes = new Map<string, number>()
  for (const category of previous.categories) {
    for (const nominee of category.nominees) {
      previousVotes.set(nominee.code, nominee.votes)
    }
  }
  const changed = new Set<string>()
  for (const category of next.categories) {
    for (const nominee of category.nominees) {
      const before = previousVotes.get(nominee.code)
      if (before !== undefined && before !== nominee.votes) {
        changed.add(nominee.code)
      }
    }
  }
  return changed
}

function nomineeMatchesQuery(nominee: TallyNominee, query: string): boolean {
  if (!query) return true
  return nominee.full_name.toLowerCase().includes(query) || nominee.code.toLowerCase().includes(query)
}

// --- Small building blocks ---

const CELL_CLASS =
  'p-2 align-middle whitespace-nowrap max-sm:flex max-sm:items-baseline max-sm:justify-between max-sm:gap-3 max-sm:border-b max-sm:border-border max-sm:py-1.5 max-sm:text-right max-sm:whitespace-normal max-sm:last:border-0 max-sm:before:content-[attr(data-label)] max-sm:before:text-left max-sm:before:font-medium max-sm:before:text-muted-foreground'

function NomineeRow({
  nominee,
  tied,
  maxVotes,
  highlighted,
}: {
  nominee: TallyNominee
  tied: boolean
  maxVotes: number
  highlighted: boolean
}) {
  const percent = maxVotes > 0 ? nominee.votes / maxVotes : 0
  return (
    <tr
      data-highlighted={highlighted || undefined}
      className={cn(
        'border-b border-border transition-colors last:border-0 max-sm:mb-3 max-sm:block max-sm:rounded-lg max-sm:border max-sm:p-2 max-sm:last:mb-0',
        !nominee.is_active && 'opacity-60',
        highlighted && 'bg-highlight/20',
      )}
    >
      <td data-label="Rank" className={CELL_CLASS}>
        <RankBadge rank={nominee.rank} tied={tied} />
      </td>
      <td data-label="Code" className={CELL_CLASS}>
        <span className="flex items-center gap-1.5">
          <CodePill code={nominee.code} />
          <CopyButton text={nominee.code} />
        </span>
      </td>
      <td data-label="Nominee" className={CELL_CLASS}>
        <span className="flex flex-col">
          <span>{nominee.full_name}</span>
          {!nominee.is_active && <span className="text-xs text-muted-foreground">Disqualified or inactive</span>}
        </span>
      </td>
      <td data-label="Votes" className={CELL_CLASS}>
        <span className="flex w-full flex-col items-end gap-1 max-sm:items-end">
          <span className="flex items-center gap-1.5">
            <span className="tabular-nums">{NUMBER_FORMAT.format(nominee.votes)}</span>
            <span className="text-xs tabular-nums text-muted-foreground">({nominee.percent.toFixed(1)}%)</span>
          </span>
          <ProportionBar value={percent} className="w-20" />
        </span>
      </td>
      <td data-label="Payments" className={cn(CELL_CLASS, 'text-right')}>
        {NUMBER_FORMAT.format(nominee.successful_payments)}
      </td>
    </tr>
  )
}

function CategoryCard({
  category,
  open,
  onToggle,
  highlightedCodes,
}: {
  category: TallyCategory
  open: boolean
  onToggle: () => void
  highlightedCodes: Set<string>
}) {
  const ties = tiedRanks(category.nominees)
  const maxVotes = Math.max(0, ...category.nominees.map((nominee) => nominee.votes))
  const buttonId = `tally-category-button-${category.id}`
  const panelId = `tally-category-panel-${category.id}`

  return (
    <Card className="overflow-hidden p-0">
      <button
        type="button"
        id={buttonId}
        className="flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span className="flex items-center gap-2 font-medium text-foreground">
          {category.name}
          {category.is_test && <Badge variant="warning">Test</Badge>}
          {!category.is_active && <StatusBadge status="inactive" />}
        </span>
        <span className="ml-auto flex items-center gap-4 text-sm text-muted-foreground">
          <span>{NUMBER_FORMAT.format(category.total_votes)} votes</span>
          <span>{NUMBER_FORMAT.format(category.successful_payments)} payments</span>
          <span>{category.vote_amount_cedis}</span>
        </span>
        <AppIcon
          icon={ChevronDownIcon}
          size="sm"
          className={cn('shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')}
        />
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        aria-hidden={!open}
        inert={!open}
        className={cn('border-t border-border', !open && 'hidden')}
      >
        <div className="p-3">
          {category.nominees.length === 0 ? (
            <p className="text-sm text-muted-foreground">No votes recorded yet.</p>
          ) : (
            <table className="w-full caption-bottom text-sm max-sm:block">
              <caption className="sr-only">{category.name}</caption>
              <thead className="max-sm:hidden">
                <tr className="border-b border-border">
                  <th scope="col" className="h-10 px-2 text-left align-middle font-medium text-foreground">
                    Rank
                  </th>
                  <th scope="col" className="h-10 px-2 text-left align-middle font-medium text-foreground">
                    Code
                  </th>
                  <th scope="col" className="h-10 px-2 text-left align-middle font-medium text-foreground">
                    Nominee
                  </th>
                  <th scope="col" className="h-10 px-2 text-right align-middle font-medium text-foreground">
                    Votes
                  </th>
                  <th scope="col" className="h-10 px-2 text-right align-middle font-medium text-foreground">
                    Payments
                  </th>
                </tr>
              </thead>
              <tbody className="max-sm:block">
                {category.nominees.map((nominee) => (
                  <NomineeRow
                    key={nominee.code}
                    nominee={nominee}
                    tied={ties.has(nominee.rank)}
                    maxVotes={maxVotes}
                    highlighted={highlightedCodes.has(nominee.code)}
                  />
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Card>
  )
}

function CategorySkeleton() {
  return (
    <Card className="flex flex-row items-center gap-3 px-4 py-3" aria-hidden="true">
      <Skeleton className="h-5 w-2/5" />
      <Skeleton className="ml-auto h-5 w-1/4" />
    </Card>
  )
}

export function TalliesPage() {
  usePageTitle('Tallies | Admin')
  const navigate = useNavigate()
  const [tallies, setTallies] = useState<AdminTallies | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshFailed, setRefreshFailed] = useState(false)
  const [generatedAt, setGeneratedAt] = useState<string | null>(null)

  const [includeTest, setIncludeTest] = useState(false)
  const [autoRefreshOn, setAutoRefreshOn] = useState(true)
  const [openIds, setOpenIds] = useState<Record<number, boolean>>({})
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<number | ''>('')
  const [highlightedCodes, setHighlightedCodes] = useState<Set<string>>(new Set())

  const previousTalliesRef = useRef<AdminTallies | null>(null)
  const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const load = useCallback(
    (isInitial: boolean) => {
      if (isInitial) setLoading(true)
      getAdminTallies(includeTest)
        .then((data) => {
          const changed = changedVoteCodes(previousTalliesRef.current, data)
          previousTalliesRef.current = data
          setTallies(data)
          setGeneratedAt(new Date().toISOString())
          setError(null)
          setRefreshFailed(false)
          if (changed.size > 0) {
            setHighlightedCodes(changed)
            if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current)
            highlightTimeoutRef.current = setTimeout(() => setHighlightedCodes(new Set()), HIGHLIGHT_MS)
          }
        })
        .catch((err) => {
          if (err instanceof ApiError && err.status === 401) {
            navigate('/admin/login', { replace: true })
            return
          }
          if (isInitial) {
            setError(err instanceof ApiError ? err.message : 'Failed to load tallies.')
          } else {
            setRefreshFailed(true)
          }
        })
        .finally(() => {
          if (isInitial) setLoading(false)
        })
    },
    [includeTest, navigate],
  )

  // A changed `includeTest` is a brand new dataset from the server's point
  // of view, so it reloads as an initial load (shows the loading state,
  // clears any previous error) rather than a silent background refresh.
  useEffect(() => {
    previousTalliesRef.current = null
    load(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [includeTest])

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    function clearTimer() {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    function startOrStop() {
      clearTimer()
      if (autoRefreshOn && !document.hidden) {
        intervalRef.current = setInterval(() => load(false), AUTO_REFRESH_MS)
      }
    }

    startOrStop()
    document.addEventListener('visibilitychange', startOrStop)
    return () => {
      clearTimer()
      document.removeEventListener('visibilitychange', startOrStop)
    }
  }, [load, autoRefreshOn])

  function handleDownloadCsv() {
    if (!tallies) return
    const rows = tallies.categories.flatMap((category) =>
      category.nominees.map((nominee) => [
        category.name,
        nominee.rank,
        nominee.code,
        nominee.full_name,
        nominee.votes,
        nominee.successful_payments,
      ]),
    )
    const csv = buildCsv(['Category', 'Rank', 'Code', 'Name', 'Votes', 'Successful payments'], rows)
    downloadCsv('tallies.csv', csv)
  }

  const categories = useMemo(() => tallies?.categories ?? [], [tallies])
  const trimmedQuery = query.trim().toLowerCase()

  const visibleCategories = useMemo(() => {
    return categories.filter((category) => {
      if (categoryFilter !== '' && category.id !== categoryFilter) return false
      if (trimmedQuery && !category.nominees.some((nominee) => nomineeMatchesQuery(nominee, trimmedQuery))) return false
      return true
    })
  }, [categories, categoryFilter, trimmedQuery])

  function expandAll() {
    setOpenIds(Object.fromEntries(categories.map((category) => [category.id, true])))
  }

  function collapseAll() {
    setOpenIds(Object.fromEntries(categories.map((category) => [category.id, false])))
  }

  const integrityIssues = tallies
    ? Object.entries(tallies.integrity).filter(([key, value]) => key !== 'integrity_ok' && typeof value === 'number' && value > 0)
    : []

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Tallies"
        description="Live vote counts for real categories. Only confirmed payments are counted."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => load(false)} disabled={loading}>
              Refresh
            </Button>
            <label htmlFor="tallies-auto-refresh" className="flex items-center gap-2 text-sm text-muted-foreground">
              <Switch id="tallies-auto-refresh" checked={autoRefreshOn} onCheckedChange={setAutoRefreshOn} />
              Auto-refresh
            </label>
            <Button variant="secondary" size="sm" onClick={handleDownloadCsv} disabled={!tallies}>
              Download CSV
            </Button>
            <Button variant="secondary" size="sm" asChild>
              <Link to="/admin/transactions">View transactions</Link>
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>Updated {formatGmt(generatedAt)}</span>
        <span>{autoRefreshOn ? 'Auto-refresh on' : 'Paused'}</span>
      </div>

      {loading && (
        <div className="flex flex-col gap-3">
          <CategorySkeleton />
          <CategorySkeleton />
        </div>
      )}

      {!loading && error && (
        <Card className="flex flex-col items-center gap-3 p-6 text-center">
          <p className="text-sm text-muted-foreground">We couldn&apos;t load the tallies right now.</p>
          <Button variant="secondary" onClick={() => load(true)}>
            Retry
          </Button>
        </Card>
      )}

      {!loading && !error && tallies && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <CardAccent>
              <StatCard
                label="Total votes"
                value={NUMBER_FORMAT.format(tallies.totals.total_votes)}
                caption="confirmed votes"
                icon={VoteIcon}
                className="rounded-t-none border-t-0"
              />
            </CardAccent>
            <CardAccent>
              <StatCard
                label="Successful payments"
                value={NUMBER_FORMAT.format(tallies.totals.successful_payments)}
                caption="paid transactions"
                icon={CreditCardIcon}
                className="rounded-t-none border-t-0"
              />
            </CardAccent>
            <CardAccent>
              <StatCard
                label="Vote amount"
                value={tallies.totals.vote_amount_cedis}
                caption="before Hubtel charges"
                icon={CircleDollarSignIcon}
                className="rounded-t-none border-t-0"
              />
            </CardAccent>
          </div>

          {tallies.integrity.integrity_ok ? (
            <div role="status" className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
              <AppIcon icon={CheckCircle2Icon} size="sm" className="shrink-0" />
              <span>All integrity checks passed</span>
            </div>
          ) : (
            <div role="status" className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
              <AppIcon icon={AlertTriangleIcon} size="sm" className="shrink-0" />
              <span>
                Data integrity issues found:{' '}
                {integrityIssues.map(([key, value], index) => (
                  <span key={key}>
                    {index > 0 && '; '}
                    {NUMBER_FORMAT.format(value as number)} {INTEGRITY_LABELS[key] ?? key}
                  </span>
                ))}
                . <Link to="/admin/transactions" className="font-medium underline">Review transactions</Link>
              </span>
            </div>
          )}

          {refreshFailed && <p className="text-sm text-muted-foreground">Could not refresh. Showing the last update.</p>}

          <div className="flex flex-wrap items-end gap-4 rounded-lg border border-border bg-card p-3">
            <label htmlFor="tallies-search" className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">Search nominee or code</span>
              <Input id="tallies-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} className="w-56" />
            </label>
            <label htmlFor="tallies-category" className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">Category</span>
              <NativeSelect
                id="tallies-category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-48"
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <label htmlFor="tallies-include-test" className="flex items-center gap-2 text-sm">
              <Switch id="tallies-include-test" checked={includeTest} onCheckedChange={setIncludeTest} />
              Include test categories
            </label>
            <div className="ml-auto flex gap-2">
              <Button variant="secondary" size="sm" onClick={expandAll} disabled={categories.length === 0}>
                Expand all
              </Button>
              <Button variant="secondary" size="sm" onClick={collapseAll} disabled={categories.length === 0}>
                Collapse all
              </Button>
            </div>
          </div>

          <p className="text-sm text-muted-foreground">
            Showing {visibleCategories.length} of {categories.length} categories
          </p>

          {categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">No categories to show.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {visibleCategories.map((category) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  open={openIds[category.id] ?? false}
                  onToggle={() => setOpenIds((prev) => ({ ...prev, [category.id]: !(prev[category.id] ?? false) }))}
                  highlightedCodes={highlightedCodes}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
