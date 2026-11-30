import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getTransactions, ApiError, type TransactionSummary, type TransactionStatus } from '../../../api/client'
import { PageHeader } from '../../../components/admin/PageHeader/PageHeader'
import { DataTable } from '../../../components/admin/DataTable/DataTable'
import { InlineError } from '../../../components/admin/InlineError/InlineError'
import { FilterBar } from '../../../components/admin/FilterBar/FilterBar'
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge'
import { Button } from '../../../components/ui/Button/Button'
import { formatGmt } from '../../../utils/formatDateTime'
import styles from './TransactionsPage.module.css'

const AUTO_REFRESH_MS = 30_000

const STATUS_OPTIONS: { value: TransactionStatus | ''; label: string }[] = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'success', label: 'Success' },
  { value: 'failed', label: 'Failed' },
  { value: 'cancelled', label: 'Cancelled' },
]

function callbackState(transaction: TransactionSummary): string {
  if (transaction.callback_sent_at) return `Sent ${formatGmt(transaction.callback_sent_at)}`
  if (transaction.status !== 'success') return 'Not due'
  return `Not sent, ${transaction.callback_attempts} attempt${transaction.callback_attempts === 1 ? '' : 's'}`
}

export function TransactionsPage() {
  const navigate = useNavigate()
  // Lets other admin pages (e.g. Tallies) deep-link here pre-filtered, via
  // ?needs_review=1 -- read once on mount, same as a bookmarked filter.
  const [searchParams] = useSearchParams()
  const [transactions, setTransactions] = useState<TransactionSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [statusFilter, setStatusFilter] = useState<TransactionStatus | ''>('')
  const [needsReviewOnly, setNeedsReviewOnly] = useState(searchParams.get('needs_review') === '1')
  const [callbackOverdueOnly, setCallbackOverdueOnly] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)

  const hasFilters = statusFilter !== '' || needsReviewOnly || callbackOverdueOnly

  const load = useCallback(() => {
    setLoading(true)
    getTransactions({
      status: statusFilter || undefined,
      needs_review: needsReviewOnly || undefined,
      callback_overdue: callbackOverdueOnly || undefined,
    })
      .then((data) => {
        setTransactions(data)
        setError(null)
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          navigate('/admin/login', { replace: true })
          return
        }
        setError(err instanceof ApiError ? err.message : 'Failed to load transactions.')
      })
      .finally(() => setLoading(false))
  }, [statusFilter, needsReviewOnly, callbackOverdueOnly, navigate])

  useEffect(load, [load])

  // Auto-refresh every 30s, but only while the tab is actually visible --
  // no point polling a backgrounded tab the admin isn't looking at.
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
      if (autoRefresh && !document.hidden) {
        intervalRef.current = setInterval(load, AUTO_REFRESH_MS)
      }
    }

    startOrStop()
    document.addEventListener('visibilitychange', startOrStop)
    return () => {
      clearTimer()
      document.removeEventListener('visibilitychange', startOrStop)
    }
  }, [autoRefresh, load])

  const counts = transactions.reduce<Record<string, number>>((acc, t) => {
    acc[t.status] = (acc[t.status] ?? 0) + 1
    return acc
  }, {})
  const summaryText = Object.entries(counts)
    .map(([status, count]) => `${count} ${status}`)
    .join(', ')

  return (
    <div>
      <PageHeader title="Transactions" description="Read-only view of recent Mobile Money payment attempts." />

      <FilterBar
        onClear={
          hasFilters
            ? () => {
                setStatusFilter('')
                setNeedsReviewOnly(false)
                setCallbackOverdueOnly(false)
              }
            : undefined
        }
      >
        <label>
          Status
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as TransactionStatus | '')}>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={needsReviewOnly}
            onChange={(e) => setNeedsReviewOnly(e.target.checked)}
          />{' '}
          Needs review only
        </label>
        <label>
          <input
            type="checkbox"
            checked={callbackOverdueOnly}
            onChange={(e) => setCallbackOverdueOnly(e.target.checked)}
          />{' '}
          Callback overdue only
        </label>
      </FilterBar>

      <div className={styles.refreshRow}>
        <Button variant="secondary" className="btn-sm" onClick={load} disabled={loading}>
          Refresh
        </Button>
        <label className={styles.autoRefreshLabel}>
          <input type="checkbox" checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} />
          Auto-refresh every 30s
        </label>
      </div>

      {error && <InlineError message={error} />}

      {!loading && !error && (
        <p className={styles.summary}>
          In the latest 100: {transactions.length === 0 ? <strong>none</strong> : <strong>{summaryText}</strong>}
        </p>
      )}

      <DataTable
        caption="Transactions"
        colSpan={9}
        isLoading={loading}
        isEmpty={!loading && transactions.length === 0}
        emptyMessage="No transactions found."
        head={
          <tr>
            <th>Time</th>
            <th>Reference</th>
            <th>Nominee</th>
            <th>Votes</th>
            <th>Amount</th>
            <th>Status</th>
            <th>Review</th>
            <th>Last check</th>
            <th>Callback</th>
            <th>Mins since fulfilment</th>
          </tr>
        }
      >
        {transactions.map((transaction) => (
          <tr key={transaction.reference}>
            <td data-label="Time">
              <time dateTime={transaction.created_at}>{formatGmt(transaction.created_at)}</time>
            </td>
            <td data-label="Reference">{transaction.reference}</td>
            <td data-label="Nominee">
              {transaction.nominee_code ? `${transaction.nominee_code} — ${transaction.nominee_name}` : '—'}
              <br />
              <small>{transaction.phone}</small>
            </td>
            <td data-label="Votes">{transaction.quantity}</td>
            <td data-label="Amount">{transaction.amount_cedis}</td>
            <td data-label="Status">
              <StatusBadge status={transaction.status} />
            </td>
            <td data-label="Review">
              {transaction.needs_review ? (
                <span className={styles.needsReview}>
                  <span aria-hidden="true">⚠</span> Needs review
                  {transaction.review_reason && <span className={styles.reviewReason}>{transaction.review_reason}</span>}
                </span>
              ) : (
                '—'
              )}
            </td>
            <td data-label="Last check">
              {transaction.last_status_outcome ? (
                <>
                  {transaction.last_status_outcome}
                  {transaction.last_status_note && <span className={styles.reviewReason}>{transaction.last_status_note}</span>}
                </>
              ) : (
                '—'
              )}
            </td>
            <td data-label="Callback">
              <span className={styles.callbackState}>{callbackState(transaction)}</span>
            </td>
            <td data-label="Mins since fulfilment">
              {transaction.minutes_since_fulfilment === null ? '—' : transaction.minutes_since_fulfilment}
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  )
}
