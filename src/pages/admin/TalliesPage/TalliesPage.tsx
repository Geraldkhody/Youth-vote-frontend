import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getAdminTallies, ApiError, type AdminTallies } from '../../../api/client'
import { PageHeader } from '../../../components/admin/PageHeader/PageHeader'
import { InlineError } from '../../../components/admin/InlineError/InlineError'
import { DataTable } from '../../../components/admin/DataTable/DataTable'
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge'
import { Button } from '../../../components/ui/Button/Button'
import { buildCsv, downloadCsv } from '../../../utils/csv'
import styles from './TalliesPage.module.css'

const AUTO_REFRESH_MS = 30_000

const INTEGRITY_LABELS: Record<string, string> = {
  success_transactions_without_vote: 'Successful payments with no matching vote',
  votes_without_success_transaction: 'Votes with no successful payment',
  amount_mismatch_count: 'Votes where the amount paid doesn\'t match the quantity',
}

export function TalliesPage() {
  const navigate = useNavigate()
  const [tallies, setTallies] = useState<AdminTallies | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [includeTest, setIncludeTest] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    getAdminTallies(includeTest)
      .then((data) => {
        setTallies(data)
        setError(null)
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          navigate('/admin/login', { replace: true })
          return
        }
        setError(err instanceof ApiError ? err.message : 'Failed to load tallies.')
      })
      .finally(() => setLoading(false))
  }, [includeTest, navigate])

  useEffect(load, [load])

  // Same pattern as TransactionsPage: refresh every 30s, but only while the
  // tab is actually visible.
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
      if (!document.hidden) {
        intervalRef.current = setInterval(load, AUTO_REFRESH_MS)
      }
    }

    startOrStop()
    document.addEventListener('visibilitychange', startOrStop)
    return () => {
      clearTimer()
      document.removeEventListener('visibilitychange', startOrStop)
    }
  }, [load])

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

  const integrityIssues = tallies
    ? Object.entries(tallies.integrity).filter(([key, value]) => key !== 'integrity_ok' && typeof value === 'number' && value > 0)
    : []

  return (
    <div>
      <PageHeader title="Tallies" description="Live vote and payment counts behind the public rankings." />

      <div className={styles.refreshRow}>
        <Button variant="secondary" className="btn-sm" onClick={load} disabled={loading}>
          Refresh
        </Button>
        <label className={styles.includeTestLabel}>
          <input
            type="checkbox"
            checked={includeTest}
            onChange={(e) => setIncludeTest(e.target.checked)}
          />
          Include test categories
        </label>
        <Button variant="secondary" className="btn-sm" onClick={handleDownloadCsv} disabled={!tallies}>
          Download CSV
        </Button>
      </div>

      {error && <InlineError message={error} />}

      {!loading && !error && tallies && (
        <>
          <div className={styles.totalsGrid}>
            <div className={`card ${styles.totalCard}`}>
              <span className={styles.totalLabel}>Total votes</span>
              <span className={styles.totalValue}>{tallies.totals.total_votes}</span>
            </div>
            <div className={`card ${styles.totalCard}`}>
              <span className={styles.totalLabel}>Successful payments</span>
              <span className={styles.totalValue}>{tallies.totals.successful_payments}</span>
            </div>
            <div className={`card ${styles.totalCard}`}>
              <span className={styles.totalLabel}>Vote amount</span>
              <span className={styles.totalValue}>{tallies.totals.vote_amount_cedis}</span>
            </div>
            <div className={`card ${styles.totalCard}`}>
              <span className={styles.totalLabel}>Unconfirmed payments</span>
              <span className={styles.totalValue}>
                {tallies.totals.unconfirmed.count} ({tallies.totals.unconfirmed.amount_cedis})
              </span>
              <Link to="/admin/transactions?needs_review=1">Review</Link>
            </div>
          </div>

          {tallies.integrity.integrity_ok ? (
            <div className={`card ${styles.integrityOk}`} role="status">
              <span aria-hidden="true">✓</span> All checks passed
            </div>
          ) : (
            <div className={`card ${styles.integrityWarning}`} role="alert">
              <p className={styles.integrityTitle}>
                <span aria-hidden="true">⚠</span> Data integrity issues found
              </p>
              <ul>
                {integrityIssues.map(([key, value]) => (
                  <li key={key}>
                    {INTEGRITY_LABELS[key] ?? key}: <strong>{String(value)}</strong>
                  </li>
                ))}
              </ul>
              <Link to="/admin/transactions">Review transactions</Link>
            </div>
          )}

          {tallies.categories.length === 0 && <p className="page-message">No categories to show.</p>}

          {tallies.categories.map((category) => (
            <div className={`card ${styles.categoryCard}`} key={category.id}>
              <h2 className={styles.categoryHeading}>
                {category.name}
                {category.is_test && <span className="status-badge status-badge--test">Test</span>}
              </h2>

              <DataTable
                caption={category.name}
                colSpan={6}
                isEmpty={category.nominees.length === 0}
                emptyMessage="No nominees in this category."
                head={
                  <tr>
                    <th>Rank</th>
                    <th>Code</th>
                    <th>Name</th>
                    <th>Votes</th>
                    <th>Successful payments</th>
                    <th>Status</th>
                  </tr>
                }
              >
                {category.nominees.map((nominee) => (
                  <tr key={nominee.code} className={nominee.is_active ? undefined : styles.inactiveRow}>
                    <td data-label="Rank">{nominee.rank}</td>
                    <td data-label="Code">{nominee.code}</td>
                    <td data-label="Name">{nominee.full_name}</td>
                    <td data-label="Votes">{nominee.votes}</td>
                    <td data-label="Successful payments">{nominee.successful_payments}</td>
                    <td data-label="Status">
                      {nominee.is_active ? (
                        <StatusBadge status="active" />
                      ) : (
                        <>
                          <StatusBadge status="inactive" />
                          <div className={styles.inactiveNote}>Disqualified or inactive</div>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </DataTable>
            </div>
          ))}
        </>
      )}
    </div>
  )
}
