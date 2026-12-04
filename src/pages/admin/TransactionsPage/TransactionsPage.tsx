import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AlertTriangleIcon } from 'lucide-react'
import { AppIcon } from '@/components/app/AppIcon/AppIcon'
import { getTransactions, ApiError, type TransactionSummary, type TransactionStatus } from '../../../api/client'
import { usePageTitle } from '../../../hooks/usePageTitle'
import { PageHeader } from '@/components/app/PageHeader/PageHeader'
import { DataTable, type DataTableColumn } from '@/components/app/DataTable/DataTable'
import { EmptyState } from '@/components/app/EmptyState/EmptyState'
import { StatusBadge } from '@/components/app/StatusBadge/StatusBadge'
import { GmtTime } from '@/components/app/GmtTime/GmtTime'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/native-select'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { formatGmt } from '../../../utils/formatDateTime'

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
  usePageTitle('Transactions | Admin')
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

  const columns: DataTableColumn<TransactionSummary>[] = [
    {
      key: 'time',
      header: 'Time',
      cell: (t) => <GmtTime iso={t.created_at} />,
    },
    { key: 'reference', header: 'Reference', cell: (t) => t.reference },
    {
      key: 'nominee',
      header: 'Nominee',
      cell: (t) => (
        <div className="flex flex-col">
          <span>{t.nominee_code ? `${t.nominee_code} — ${t.nominee_name}` : '—'}</span>
          <span className="text-xs text-muted-foreground">{t.phone}</span>
        </div>
      ),
    },
    { key: 'votes', header: 'Votes', cell: (t) => t.quantity, align: 'right' },
    { key: 'amount', header: 'Amount', cell: (t) => t.amount_cedis, align: 'right' },
    { key: 'status', header: 'Status', cell: (t) => <StatusBadge status={t.status} /> },
    {
      key: 'review',
      header: 'Review',
      cell: (t) =>
        t.needs_review ? (
          <span className="flex items-center gap-1.5 text-destructive">
            <AppIcon icon={AlertTriangleIcon} size="sm" />
            <span className="flex flex-col">
              <span>Needs review</span>
              {t.review_reason && <span className="text-xs text-muted-foreground">{t.review_reason}</span>}
            </span>
          </span>
        ) : (
          '—'
        ),
    },
    {
      key: 'last_check',
      header: 'Last check',
      cell: (t) =>
        t.last_status_outcome ? (
          <span className="flex flex-col">
            <span>{t.last_status_outcome}</span>
            {t.last_status_note && <span className="text-xs text-muted-foreground">{t.last_status_note}</span>}
          </span>
        ) : (
          '—'
        ),
    },
    { key: 'callback', header: 'Callback', cell: (t) => callbackState(t) },
    {
      key: 'minutes_since_fulfilment',
      header: 'Mins since fulfilment',
      cell: (t) => (t.minutes_since_fulfilment === null ? '—' : t.minutes_since_fulfilment),
      align: 'right',
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Transactions" description="Read-only view of recent Mobile Money payment attempts." />

      <div className="flex flex-wrap items-end gap-4 rounded-lg border border-border bg-card p-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted-foreground">Status</span>
          <NativeSelect
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TransactionStatus | '')}
            className="w-44"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={needsReviewOnly} onCheckedChange={(checked) => setNeedsReviewOnly(checked === true)} />
          Needs review only
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={callbackOverdueOnly}
            onCheckedChange={(checked) => setCallbackOverdueOnly(checked === true)}
          />
          Callback overdue only
        </label>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setStatusFilter('')
              setNeedsReviewOnly(false)
              setCallbackOverdueOnly(false)
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Button variant="secondary" size="sm" onClick={load} disabled={loading}>
          Refresh
        </Button>
        <label htmlFor="transactions-auto-refresh" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Switch id="transactions-auto-refresh" checked={autoRefresh} onCheckedChange={setAutoRefresh} />
          Auto-refresh every 30s
        </label>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {!loading && !error && (
        <p className="text-sm text-muted-foreground">
          In the latest 100: {transactions.length === 0 ? <strong>none</strong> : <strong>{summaryText}</strong>}
        </p>
      )}

      <DataTable
        caption="Transactions"
        columns={columns}
        rows={transactions}
        getRowId={(t) => t.reference}
        loading={loading}
        empty={<EmptyState message="No transactions found." />}
      />
    </div>
  )
}
