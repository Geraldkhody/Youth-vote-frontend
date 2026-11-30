import { useCallback, useEffect, useMemo, useRef, useState, type SVGProps } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getAdminTallies, ApiError, type AdminTallies, type TallyCategory, type TallyNominee } from '../../../api/client'
import { PageHeader } from '../../../components/admin/PageHeader/PageHeader'
import { DataTable } from '../../../components/admin/DataTable/DataTable'
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge'
import { Button } from '../../../components/ui/Button/Button'
import { formatGmt } from '../../../utils/formatDateTime'
import { buildCsv, downloadCsv } from '../../../utils/csv'
import styles from './TalliesPage.module.css'

const AUTO_REFRESH_MS = 30_000
const HIGHLIGHT_MS = 1_500

const NUMBER_FORMAT = new Intl.NumberFormat('en-US')

const INTEGRITY_LABELS: Record<string, string> = {
  success_transactions_without_vote: 'successful payments with no matching vote',
  votes_without_success_transaction: 'votes with no successful payment',
  amount_mismatch_count: "votes where the amount paid doesn't match the quantity",
}

// --- Small inline icons (aria-hidden, decorative only) ---

function VotesIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" {...props}>
      <path d="M9 11l3 3 8-8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function PaymentsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18" strokeLinecap="round" />
    </svg>
  )
}

function AmountIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v10M9.5 9.5h3.2a1.8 1.8 0 1 1 0 3.6H9.5m0 0h3.2a1.8 1.8 0 1 1 0 3.6H9.5" strokeLinecap="round" />
    </svg>
  )
}

function CheckIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" {...props}>
      <path d="M4 12l5 5L20 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function WarningIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" {...props}>
      <path d="M12 3L2 20h20L12 3z" strokeLinejoin="round" />
      <path d="M12 10v4M12 17.5h.01" strokeLinecap="round" />
    </svg>
  )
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

function VoteBar({ votes, maxVotes }: { votes: number; maxVotes: number }) {
  const percent = maxVotes > 0 ? Math.round((votes / maxVotes) * 100) : 0
  return (
    <span className={styles.voteBarTrack} aria-hidden="true">
      <span className={styles.voteBarFill} style={{ width: `${percent}%` }} />
    </span>
  )
}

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
  return (
    <tr
      className={[!nominee.is_active && styles.inactiveRow, highlighted && styles.highlightRow].filter(Boolean).join(' ') || undefined}
      data-highlighted={highlighted || undefined}
    >
      <td data-label="Rank">
        <RankBadge rank={nominee.rank} tied={tied} />
      </td>
      <td data-label="Code">
        <span className={styles.codeGroup}>
          <span className={styles.codePill}>{nominee.code}</span>
          <CopyCodeButton code={nominee.code} />
        </span>
      </td>
      <td data-label="Nominee">
        {nominee.full_name}
        {!nominee.is_active && <div className={styles.inactiveNote}>Disqualified or inactive</div>}
      </td>
      <td data-label="Votes">
        <span className={styles.votesCell}>
          <span className={styles.votesNumber}>{NUMBER_FORMAT.format(nominee.votes)}</span>
          <VoteBar votes={nominee.votes} maxVotes={maxVotes} />
        </span>
      </td>
      <td data-label="Payments">{NUMBER_FORMAT.format(nominee.successful_payments)}</td>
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
    <div className={`card ${styles.categoryCard}`}>
      <button type="button" id={buttonId} className={styles.cardHeader} aria-expanded={open} aria-controls={panelId} onClick={onToggle}>
        <span className={styles.cardNameRow}>
          <span className={styles.cardName}>{category.name}</span>
          {category.is_test && <span className="status-badge status-badge--test">Test</span>}
          {!category.is_active && <StatusBadge status="inactive" />}
        </span>
        <span className={styles.cardStats}>
          <span>{NUMBER_FORMAT.format(category.total_votes)} votes</span>
          <span>{NUMBER_FORMAT.format(category.successful_payments)} payments</span>
          <span>{category.vote_amount_cedis}</span>
        </span>
        <span className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`} aria-hidden="true">
          &#9660;
        </span>
      </button>

      <div id={panelId} role="region" aria-labelledby={buttonId} aria-hidden={!open} inert={!open} className={`${styles.panel} ${open ? styles.panelOpen : ''}`}>
        <div className={styles.panelInner}>
          {category.nominees.length === 0 ? (
            <p className="page-message">No votes recorded yet.</p>
          ) : (
            <DataTable
              caption={category.name}
              colSpan={5}
              head={
                <tr>
                  <th>Rank</th>
                  <th>Code</th>
                  <th>Nominee</th>
                  <th>Votes</th>
                  <th>Payments</th>
                </tr>
              }
            >
              {category.nominees.map((nominee) => (
                <NomineeRow
                  key={nominee.code}
                  nominee={nominee}
                  tied={ties.has(nominee.rank)}
                  maxVotes={maxVotes}
                  highlighted={highlightedCodes.has(nominee.code)}
                />
              ))}
            </DataTable>
          )}
        </div>
      </div>
    </div>
  )
}

function CategorySkeleton() {
  return (
    <div className={`card ${styles.categoryCard} ${styles.skeletonCard}`} aria-hidden="true">
      <div className={styles.skeletonHeader}>
        <span className={styles.skeletonBar} style={{ width: '40%' }} />
        <span className={styles.skeletonBar} style={{ width: '30%' }} />
      </div>
    </div>
  )
}

export function TalliesPage() {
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
    <div>
      <PageHeader
        title="Tallies"
        description="Live vote counts for real categories. Only confirmed payments are counted."
        actions={
          <>
            <Button variant="secondary" className="btn-sm" onClick={() => load(false)} disabled={loading}>
              Refresh
            </Button>
            <label className={styles.switchLabel}>
              <input type="checkbox" checked={autoRefreshOn} onChange={(e) => setAutoRefreshOn(e.target.checked)} />
              Auto-refresh
            </label>
            <Button variant="secondary" className="btn-sm" onClick={handleDownloadCsv} disabled={!tallies}>
              Download CSV
            </Button>
            <Button variant="secondary" className="btn-sm" to="/admin/transactions">
              View transactions
            </Button>
          </>
        }
      />

      <div className={styles.metaRow}>
        <span>Updated {formatGmt(generatedAt)}</span>
        <span>{autoRefreshOn ? 'Auto-refresh on' : 'Paused'}</span>
      </div>

      {loading && (
        <div className={styles.categoryList}>
          <CategorySkeleton />
          <CategorySkeleton />
        </div>
      )}

      {!loading && error && (
        <div className={`card ${styles.messageCard}`}>
          <p className="page-message">We couldn&apos;t load the tallies right now.</p>
          <Button variant="secondary" onClick={() => load(true)}>
            Retry
          </Button>
        </div>
      )}

      {!loading && !error && tallies && (
        <>
          <div className={styles.summaryGrid}>
            <div className={`card ${styles.summaryCard}`}>
              <VotesIcon />
              <span className={styles.summaryLabel}>Total votes</span>
              <span className={styles.summaryValue}>{NUMBER_FORMAT.format(tallies.totals.total_votes)}</span>
              <span className={styles.summaryCaption}>confirmed votes</span>
            </div>
            <div className={`card ${styles.summaryCard}`}>
              <PaymentsIcon />
              <span className={styles.summaryLabel}>Successful payments</span>
              <span className={styles.summaryValue}>{NUMBER_FORMAT.format(tallies.totals.successful_payments)}</span>
              <span className={styles.summaryCaption}>paid transactions</span>
            </div>
            <div className={`card ${styles.summaryCard}`}>
              <AmountIcon />
              <span className={styles.summaryLabel}>Vote amount</span>
              <span className={styles.summaryValue}>{tallies.totals.vote_amount_cedis}</span>
              <span className={styles.summaryCaption}>before Hubtel charges</span>
            </div>
          </div>

          {tallies.integrity.integrity_ok ? (
            <div className={`${styles.integrityBar} ${styles.integrityOk}`} role="status">
              <CheckIcon />
              <span>All integrity checks passed</span>
            </div>
          ) : (
            <div className={`${styles.integrityBar} ${styles.integrityWarning}`} role="status">
              <WarningIcon />
              <span>
                Data integrity issues found:{' '}
                {integrityIssues.map(([key, value], index) => (
                  <span key={key}>
                    {index > 0 && '; '}
                    {NUMBER_FORMAT.format(value as number)} {INTEGRITY_LABELS[key] ?? key}
                  </span>
                ))}
                . <Link to="/admin/transactions">Review transactions</Link>
              </span>
            </div>
          )}

          {refreshFailed && <p className={styles.refreshNote}>Could not refresh. Showing the last update.</p>}

          <div className={styles.toolbar}>
            <div className="field">
              <label htmlFor="tallies-search">Search nominee or code</label>
              <input id="tallies-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="tallies-category">Category</label>
              <select
                id="tallies-category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value === '' ? '' : Number(e.target.value))}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <label className={styles.switchLabel}>
              <input type="checkbox" checked={includeTest} onChange={(e) => setIncludeTest(e.target.checked)} />
              Include test categories
            </label>
            <div className={styles.toolbarActions}>
              <Button variant="secondary" className="btn-sm" onClick={expandAll} disabled={categories.length === 0}>
                Expand all
              </Button>
              <Button variant="secondary" className="btn-sm" onClick={collapseAll} disabled={categories.length === 0}>
                Collapse all
              </Button>
            </div>
          </div>

          <p className={styles.showingCount}>
            Showing {visibleCategories.length} of {categories.length} categories
          </p>

          {categories.length === 0 ? (
            <p className="page-message">No categories to show.</p>
          ) : (
            <div className={styles.categoryList}>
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
