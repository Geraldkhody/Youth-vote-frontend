import { useEffect, useState } from 'react'
import {
  getNominations,
  getAllCategories,
  approveNomination,
  rejectNomination,
  mergeNomination,
  getNominees,
  getNominee,
  ApiError,
  type Nomination,
  type NomineeSummary,
  type Category,
} from '../../../api/client'
import { usePageTitle } from '../../../hooks/usePageTitle'
import { notify } from '@/components/app/notify/notify'
import { StatusBadge } from '@/components/app/StatusBadge/StatusBadge'
import { PageHeader } from '@/components/app/PageHeader/PageHeader'
import { DataTable, type DataTableColumn } from '@/components/app/DataTable/DataTable'
import { EmptyState } from '@/components/app/EmptyState/EmptyState'
import { ConfirmDialog } from '@/components/app/ConfirmDialog/ConfirmDialog'
import { CodePill } from '@/components/app/CodePill/CodePill'
import { GmtTime } from '@/components/app/GmtTime/GmtTime'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/native-select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected'

export function NominationsPage() {
  usePageTitle('Nominations | Admin')
  const [categories, setCategories] = useState<Category[]>([])
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [nominations, setNominations] = useState<Nomination[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getAllCategories().then(setCategories).catch(() => {})
  }, [])

  async function reload() {
    setLoading(true)
    setError(null)
    try {
      const data = await getNominations({
        status: statusFilter === 'all' ? undefined : statusFilter,
        category_id: categoryFilter ? Number(categoryFilter) : undefined,
      })
      setNominations(data)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load nominations.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, categoryFilter])

  const hasFilters = statusFilter !== 'all' || categoryFilter !== ''
  const pendingCount = nominations.filter((n) => n.status === 'pending').length

  const columns: DataTableColumn<Nomination>[] = [
    {
      key: 'nominee',
      header: 'Nominee',
      cell: (n) => (
        <div className="flex flex-col">
          <span>{n.nominee_name}</span>
          <span className="text-xs text-muted-foreground">{n.nominee_phone}</span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      cell: (n) => {
        const category = categories.find((c) => c.id === n.category_id)
        return category ? `${category.code_letter} — ${category.name}` : n.category_id
      },
    },
    {
      key: 'nominator',
      header: 'Nominator',
      cell: (n) => (
        <div className="flex flex-col">
          <span>{n.nominator_name}</span>
          <span className="text-xs text-muted-foreground">{n.nominator_phone}</span>
        </div>
      ),
    },
    { key: 'status', header: 'Status', cell: (n) => <StatusBadge status={n.status} /> },
    { key: 'created', header: 'Created', cell: (n) => <GmtTime iso={n.created_at} /> },
    {
      key: 'nominee_code',
      header: 'Nominee code',
      cell: (n) => <NomineeCodeCell nomination={n} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      cell: (n) => <NominationActions nomination={n} categories={categories} onChanged={reload} />,
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Nominations" description="Review, approve, reject, or merge submitted nominations." />

      <div className="flex flex-wrap items-end gap-4 rounded-lg border border-border bg-card p-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted-foreground">Status</span>
          <NativeSelect
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="w-40"
          >
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </NativeSelect>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted-foreground">Category</span>
          <NativeSelect value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="w-56">
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </NativeSelect>
        </label>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setStatusFilter('all')
              setCategoryFilter('')
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {!loading && <p className="text-sm text-muted-foreground">{pendingCount} pending</p>}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <DataTable
        caption="Nominations"
        columns={columns}
        rows={nominations}
        getRowId={(n) => String(n.id)}
        loading={loading}
        empty={<EmptyState message="No nominations found." />}
      />
    </div>
  )
}

function NomineeCodeCell({ nomination }: { nomination: Nomination }) {
  const [nomineeCode, setNomineeCode] = useState<string | null>(null)

  useEffect(() => {
    if (nomination.status === 'approved' && nomination.nominee_id) {
      getNominee(nomination.nominee_id)
        .then((nominee) => setNomineeCode(nominee.code))
        .catch(() => {})
    }
  }, [nomination.status, nomination.nominee_id])

  return (
    <div className="flex flex-col gap-1">
      {nomination.status === 'approved' && nomineeCode && <CodePill code={nomineeCode} />}
      {nomination.rejection_reason && (
        <span className="text-xs text-muted-foreground">Reason: {nomination.rejection_reason}</span>
      )}
    </div>
  )
}

function NominationActions({
  nomination,
  categories,
  onChanged,
}: {
  nomination: Nomination
  categories: Category[]
  onChanged: () => void
}) {
  const [approving, setApproving] = useState(false)
  const [approveError, setApproveError] = useState<string | null>(null)
  const [showRejectDialog, setShowRejectDialog] = useState(false)
  const [showMergeDialog, setShowMergeDialog] = useState(false)

  async function handleApprove() {
    setApproving(true)
    setApproveError(null)
    try {
      await approveNomination(nomination.id)
      notify.success(`${nomination.nominee_name} approved.`)
      onChanged()
    } catch (err) {
      setApproveError(err instanceof ApiError ? err.message : 'Failed to approve.')
    } finally {
      setApproving(false)
    }
  }

  async function handleReject(reason?: string) {
    await rejectNomination(nomination.id, reason ?? '')
    setShowRejectDialog(false)
    notify.success(`${nomination.nominee_name} rejected.`)
    onChanged()
  }

  async function handleMerge(nomineeId: number) {
    await mergeNomination(nomination.id, nomineeId)
    setShowMergeDialog(false)
    notify.success(`${nomination.nominee_name} merged.`)
    onChanged()
  }

  if (nomination.status !== 'pending') return null

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={handleApprove} disabled={approving}>
          {approving ? 'Approving…' : 'Approve'}
        </Button>
        <Button variant="destructive" size="sm" onClick={() => setShowRejectDialog(true)} disabled={approving}>
          Reject
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setShowMergeDialog(true)} disabled={approving}>
          Merge…
        </Button>
      </div>
      {approveError && (
        <p role="alert" className="text-sm text-destructive">
          {approveError}
        </p>
      )}

      <ConfirmDialog
        open={showRejectDialog}
        onOpenChange={setShowRejectDialog}
        title="Reject nomination"
        description={`Reject the nomination for ${nomination.nominee_name}?`}
        confirmLabel="Reject"
        variant="destructive"
        reasonLabel="Reason for rejection"
        onConfirm={handleReject}
      />

      {showMergeDialog && (
        <MergeDialog
          categoryId={nomination.category_id}
          categoryName={categories.find((c) => c.id === nomination.category_id)?.name}
          onConfirm={handleMerge}
          onOpenChange={setShowMergeDialog}
        />
      )}
    </div>
  )
}

function MergeDialog({
  categoryId,
  categoryName,
  onConfirm,
  onOpenChange,
}: {
  categoryId: number
  categoryName?: string
  onConfirm: (nomineeId: number) => Promise<void>
  onOpenChange: (open: boolean) => void
}) {
  const [nominees, setNominees] = useState<NomineeSummary[] | null>(null)
  const [selectedNomineeId, setSelectedNomineeId] = useState('')
  const [loadError, setLoadError] = useState<string | null>(null)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getNominees(categoryId)
      .then(setNominees)
      .catch((err) => setLoadError(err instanceof ApiError ? err.message : 'Failed to load nominees.'))
  }, [categoryId])

  async function handleConfirm() {
    setBusy(true)
    setConfirmError(null)
    try {
      await onConfirm(Number(selectedNomineeId))
    } catch (err) {
      setConfirmError(err instanceof ApiError ? err.message : 'Failed to merge.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !busy && onOpenChange(open)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Merge into an existing nominee</DialogTitle>
          <DialogDescription>
            Choose the active nominee in {categoryName ?? 'this category'} this nomination should be merged into.
          </DialogDescription>
        </DialogHeader>

        {loadError && (
          <p role="alert" className="text-sm text-destructive">
            {loadError}
          </p>
        )}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="merge-nominee">Nominee</Label>
          <NativeSelect
            id="merge-nominee"
            value={selectedNomineeId}
            onChange={(e) => setSelectedNomineeId(e.target.value)}
            disabled={busy}
          >
            <option value="">Choose an existing nominee</option>
            {nominees?.map((nominee) => (
              <option key={nominee.id} value={nominee.id}>
                {nominee.code} — {nominee.full_name}
              </option>
            ))}
          </NativeSelect>
        </div>

        {confirmError && (
          <p role="alert" className="text-sm text-destructive">
            {confirmError}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={busy || !selectedNomineeId} onClick={handleConfirm}>
            Confirm merge
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
