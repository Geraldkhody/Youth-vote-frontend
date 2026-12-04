import { useEffect, useState } from 'react'
import { ArrowLeftIcon } from 'lucide-react'
import { AppIcon } from '@/components/app/AppIcon/AppIcon'
import {
  getNominees,
  getNominee,
  updateNominee,
  deactivateNominee,
  ApiError,
  type NomineeSummary,
  type Nominee,
  type Category,
} from '../../../api/client'
import { useCategories } from '../../../hooks/useCategories'
import { usePageTitle } from '../../../hooks/usePageTitle'
import { notify } from '@/components/app/notify/notify'
import { PageHeader } from '@/components/app/PageHeader/PageHeader'
import { DataTable, type DataTableColumn } from '@/components/app/DataTable/DataTable'
import { EmptyState } from '@/components/app/EmptyState/EmptyState'
import { ConfirmDialog } from '@/components/app/ConfirmDialog/ConfirmDialog'
import { FormField } from '@/components/app/FormField/FormField'
import { CodePill } from '@/components/app/CodePill/CodePill'
import { CopyButton } from '@/components/app/CopyButton/CopyButton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'

export function NomineesPage() {
  usePageTitle('Nominees | Admin')
  const { categories } = useCategories()
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [nominees, setNominees] = useState<NomineeSummary[]>([])
  const [loading, setLoading] = useState(false)
  const [listError, setListError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(null)

  function reloadNominees() {
    if (!selectedCategory) return
    getNominees(selectedCategory.id).then(setNominees).catch(() => {})
  }

  useEffect(() => {
    if (!selectedCategory) {
      setNominees([])
      return
    }
    setLoading(true)
    setListError(null)
    getNominees(selectedCategory.id)
      .then(setNominees)
      .catch((err) => setListError(err instanceof ApiError ? err.message : 'Failed to load nominees.'))
      .finally(() => setLoading(false))
  }, [selectedCategory])

  function selectCategory(category: Category) {
    setSelectedCategory(category)
    setSelectedId(null)
  }

  const columns: DataTableColumn<NomineeSummary>[] = [
    { key: 'code', header: 'Code', cell: (n) => <CodePill code={n.code} /> },
    { key: 'name', header: 'Name', cell: (n) => n.full_name },
    {
      key: 'actions',
      header: 'Actions',
      cell: (n) => (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setSelectedId(n.id)}>
            View
          </Button>
          <CopyButton text={n.code} />
        </div>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Nominees" description="This list shows active nominees only." />

      {!selectedCategory && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <button type="button" key={category.id} onClick={() => selectCategory(category)} className="text-left">
              <Card className="h-full transition-colors hover:bg-muted/50">
                <CardHeader>
                  <CardTitle>{category.name}</CardTitle>
                  {category.description && <CardDescription>{category.description}</CardDescription>}
                </CardHeader>
              </Card>
            </button>
          ))}
          {categories.length === 0 && <p className="text-sm text-muted-foreground">No categories yet.</p>}
        </div>
      )}

      {selectedCategory && (
        <>
          <Button variant="secondary" size="sm" className="self-start" onClick={() => setSelectedCategory(null)}>
            <AppIcon icon={ArrowLeftIcon} size="sm" />
            Back to categories
          </Button>

          <h2 className="text-lg font-semibold text-foreground">{selectedCategory.name}</h2>

          {listError && (
            <p role="alert" className="text-sm text-destructive">
              {listError}
            </p>
          )}

          <DataTable
            caption={`Nominees in ${selectedCategory.name}`}
            columns={columns}
            rows={nominees}
            getRowId={(n) => String(n.id)}
            loading={loading}
            empty={<EmptyState message="No active nominees in this category." />}
          />

          <Sheet open={selectedId !== null} onOpenChange={(open) => !open && setSelectedId(null)}>
            <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-4 sm:max-w-md">
              {selectedId !== null && <NomineeDetail nomineeId={selectedId} onChanged={reloadNominees} />}
            </SheetContent>
          </Sheet>
        </>
      )}
    </div>
  )
}

function NomineeDetail({ nomineeId, onChanged }: { nomineeId: number; onChanged: () => void }) {
  const [nominee, setNominee] = useState<Nominee | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false)

  function load() {
    setError(null)
    getNominee(nomineeId)
      .then((data) => {
        setNominee(data)
        setFullName(data.full_name)
        setPhone(data.phone)
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load nominee.'))
  }

  useEffect(load, [nomineeId])

  async function handleSave() {
    setSaving(true)
    setError(null)
    try {
      const updated = await updateNominee(nomineeId, { full_name: fullName, phone })
      setNominee(updated)
      notify.success('Nominee updated.')
      onChanged()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save changes.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeactivate(reason?: string) {
    const updated = await deactivateNominee(nomineeId, reason ?? '')
    setNominee(updated)
    setShowDeactivateDialog(false)
    notify.success('Nominee deactivated.')
    onChanged()
  }

  if (!nominee) {
    return (
      <>
        <SheetHeader>
          <SheetTitle>Nominee</SheetTitle>
        </SheetHeader>
        {error ? (
          <p role="alert" className="px-4 text-sm text-destructive">
            {error}
          </p>
        ) : (
          <p className="px-4 text-sm text-muted-foreground">Loading…</p>
        )}
      </>
    )
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle>
          {nominee.code} — {nominee.full_name}
        </SheetTitle>
        <SheetDescription className="sr-only">Nominee details and edit form</SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-4 px-4 pb-4">
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <FormField id="nominee_full_name" label="Full name">
          <Input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </FormField>
        <FormField id="nominee_phone" label="Phone">
          <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </FormField>
        <Button onClick={handleSave} disabled={saving} className="self-start">
          {saving ? 'Saving…' : 'Save changes'}
        </Button>

        {!nominee.is_active && (
          <p className="text-sm text-muted-foreground">Deactivated: {nominee.deactivation_reason}</p>
        )}

        {nominee.is_active && (
          <Button variant="destructive" onClick={() => setShowDeactivateDialog(true)} disabled={saving} className="self-start">
            Deactivate
          </Button>
        )}

        <ConfirmDialog
          open={showDeactivateDialog}
          onOpenChange={setShowDeactivateDialog}
          title="Deactivate nominee"
          description={`Deactivate ${nominee.full_name}? They will be hidden from the public nominee list.`}
          confirmLabel="Deactivate"
          variant="destructive"
          reasonLabel="Reason for deactivation"
          onConfirm={handleDeactivate}
        />
      </div>
    </>
  )
}
