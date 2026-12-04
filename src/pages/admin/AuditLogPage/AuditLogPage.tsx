import { useEffect, useState } from 'react'
import { getAuditLog, ApiError, type AuditLogEntry } from '../../../api/client'
import { usePageTitle } from '../../../hooks/usePageTitle'
import { PageHeader } from '@/components/app/PageHeader/PageHeader'
import { DataTable, type DataTableColumn } from '@/components/app/DataTable/DataTable'
import { EmptyState } from '@/components/app/EmptyState/EmptyState'
import { GmtTime } from '@/components/app/GmtTime/GmtTime'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

// Audit rows should never contain these, but if a bug ever puts one there,
// never render it -- strip it out rather than trusting the server shape.
const SENSITIVE_KEYS = ['password', 'password_hash']

function sanitizeDetails(details: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!details) return details
  const cleaned = { ...details }
  for (const key of SENSITIVE_KEYS) {
    delete cleaned[key]
  }
  return cleaned
}

function DetailsCell({ details }: { details: Record<string, unknown> | null }) {
  if (!details) return <>—</>
  return (
    <details>
      <summary className="cursor-pointer text-primary">View</summary>
      <pre className="mt-2 max-w-xs overflow-x-auto rounded-md bg-muted p-2 font-mono text-xs whitespace-pre-wrap wrap-break-word">
        {JSON.stringify(sanitizeDetails(details), null, 2)}
      </pre>
    </details>
  )
}

export function AuditLogPage() {
  usePageTitle('Audit log | Admin')
  const [entries, setEntries] = useState<AuditLogEntry[]>([])
  const [actionFilter, setActionFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    getAuditLog(actionFilter || undefined)
      .then(setEntries)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load audit log.'))
      .finally(() => setLoading(false))
  }, [actionFilter])

  const columns: DataTableColumn<AuditLogEntry>[] = [
    { key: 'when', header: 'When', cell: (e) => <GmtTime iso={e.created_at} /> },
    { key: 'admin', header: 'Admin', cell: (e) => e.admin_id ?? '—' },
    { key: 'action', header: 'Action', cell: (e) => e.action },
    { key: 'entity', header: 'Entity', cell: (e) => `${e.entity_type} #${e.entity_id}` },
    { key: 'details', header: 'Details', cell: (e) => <DetailsCell details={e.details} /> },
  ]

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Audit log" description="Every admin action, newest first." />

      <div className="flex flex-wrap items-end gap-4 rounded-lg border border-border bg-card p-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted-foreground">Filter by action</span>
          <Input
            type="text"
            placeholder="e.g. nomination.approve"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="w-56"
          />
        </label>
        {actionFilter && (
          <Button variant="ghost" size="sm" onClick={() => setActionFilter('')}>
            Clear filters
          </Button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <DataTable
        caption="Audit log"
        columns={columns}
        rows={entries}
        getRowId={(e) => String(e.id)}
        loading={loading}
        empty={<EmptyState message="No entries found." />}
      />
    </div>
  )
}
