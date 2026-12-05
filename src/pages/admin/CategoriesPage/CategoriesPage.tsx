import { useEffect, useState, type FormEvent } from 'react'
import { PlusIcon } from 'lucide-react'
import { AppIcon } from '@/components/app/AppIcon/AppIcon'
import { getAllCategories, createCategory, updateCategory, deleteCategory, ApiError, type Category } from '../../../api/client'
import { usePageTitle } from '../../../hooks/usePageTitle'
import { notify } from '@/components/app/notify/notify'
import { PageHeader } from '@/components/app/PageHeader/PageHeader'
import { DataTable, type DataTableColumn } from '@/components/app/DataTable/DataTable'
import { EmptyState } from '@/components/app/EmptyState/EmptyState'
import { ConfirmDialog } from '@/components/app/ConfirmDialog/ConfirmDialog'
import { FormField } from '@/components/app/FormField/FormField'
import { StatusBadge } from '@/components/app/StatusBadge/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'

const EMPTY_FORM = { name: '', code_letter: '', description: '' }

export function CategoriesPage() {
  usePageTitle('Categories | Admin')
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)

  function reload() {
    setLoading(true)
    setListError(null)
    getAllCategories()
      .then(setCategories)
      .catch((err) => setListError(err instanceof ApiError ? err.message : 'Failed to load categories.'))
      .finally(() => setLoading(false))
  }

  useEffect(reload, [])

  const columns: DataTableColumn<Category>[] = [
    { key: 'letter', header: 'Letter', cell: (c) => <CategoryCell category={c} field="code_letter" /> },
    { key: 'name', header: 'Name', cell: (c) => <CategoryCell category={c} field="name" /> },
    { key: 'description', header: 'Description', wrap: true, cell: (c) => <CategoryCell category={c} field="description" /> },
    { key: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.is_active ? 'active' : 'inactive'} /> },
    { key: 'actions', header: 'Actions', cell: (c) => <CategoryActions category={c} onChanged={reload} /> },
  ]

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Categories"
        description="Create and manage award categories."
        actions={
          <Button variant="secondary" onClick={() => setShowAddForm((v) => !v)}>
            {!showAddForm && <AppIcon icon={PlusIcon} size="sm" />}
            {showAddForm ? 'Cancel' : 'Add category'}
          </Button>
        }
      />

      {showAddForm && (
        <AddCategoryForm
          onCreated={() => {
            setShowAddForm(false)
            reload()
          }}
        />
      )}

      {listError && (
        <p role="alert" className="text-sm text-destructive">
          {listError}
        </p>
      )}

      <DataTable
        caption="Categories"
        columns={columns}
        rows={categories}
        getRowId={(c) => String(c.id)}
        loading={loading}
        empty={<EmptyState message="No categories yet." />}
      />
    </div>
  )
}

function CategoryCell({ category, field }: { category: Category; field: 'code_letter' | 'name' | 'description' }) {
  const value = category[field]
  if (field === 'description') {
    return value ? <>{value}</> : <span className="text-muted-foreground">—</span>
  }
  return <>{value}</>
}

function AddCategoryForm({ onCreated }: { onCreated: () => void }) {
  const [values, setValues] = useState(EMPTY_FORM)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await createCategory({
        name: values.name.trim(),
        code_letter: values.code_letter.trim(),
        description: values.description.trim() || undefined,
      })
      setValues(EMPTY_FORM)
      onCreated()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create category.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>New category</CardTitle>
      </CardHeader>
      <CardContent>
        {error && (
          <p role="alert" className="mb-4 text-sm text-destructive">
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <FormField id="new_category_name" label="Name">
            <Input type="text" value={values.name} onChange={(e) => setValues((prev) => ({ ...prev, name: e.target.value }))} />
          </FormField>

          <FormField id="new_category_letter" label="Code letter" hint="1-3 letters, A-Z">
            <Input
              type="text"
              maxLength={3}
              value={values.code_letter}
              onChange={(e) => setValues((prev) => ({ ...prev, code_letter: e.target.value }))}
            />
          </FormField>

          <FormField id="new_category_description" label="Description (optional)">
            <Input
              type="text"
              value={values.description}
              onChange={(e) => setValues((prev) => ({ ...prev, description: e.target.value }))}
            />
          </FormField>

          <Button type="submit" disabled={submitting} className="self-start">
            {submitting ? 'Creating…' : 'Create category'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function CategoryActions({ category, onChanged }: { category: Category; onChanged: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)

  async function handleToggleActive() {
    setBusy(true)
    setError(null)
    try {
      await updateCategory(category.id, { is_active: !category.is_active })
      setShowDeactivateDialog(false)
      notify.success(category.is_active ? 'Category deactivated.' : 'Category reactivated.')
      onChanged()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update category.')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    await deleteCategory(category.id)
    setShowDeleteDialog(false)
    notify.success('Category deleted.')
    onChanged()
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => setShowEditDialog(true)} disabled={busy}>
          Edit
        </Button>
        <Button
          variant={category.is_active ? 'destructive' : 'secondary'}
          size="sm"
          onClick={() => setShowDeactivateDialog(true)}
          disabled={busy}
        >
          {category.is_active ? 'Deactivate' : 'Reactivate'}
        </Button>
        <Button variant="destructive" size="sm" onClick={() => setShowDeleteDialog(true)} disabled={busy}>
          Delete
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {showEditDialog && <EditCategoryDialog category={category} onOpenChange={setShowEditDialog} onSaved={onChanged} />}

      <ConfirmDialog
        open={showDeactivateDialog}
        onOpenChange={setShowDeactivateDialog}
        title={category.is_active ? 'Deactivate category' : 'Reactivate category'}
        description={
          category.is_active
            ? `Deactivate "${category.name}"? It will be hidden from the public categories list.`
            : `Reactivate "${category.name}"? It will show up on the public categories list again.`
        }
        confirmLabel={category.is_active ? 'Deactivate' : 'Reactivate'}
        variant={category.is_active ? 'destructive' : 'default'}
        onConfirm={handleToggleActive}
      />

      <ConfirmDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        title="Delete category"
        description={`Delete "${category.name}"? This also permanently deletes its nominations and nominees. This cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </div>
  )
}

function EditCategoryDialog({
  category,
  onOpenChange,
  onSaved,
}: {
  category: Category
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const [name, setName] = useState(category.name)
  const [codeLetter, setCodeLetter] = useState(category.code_letter)
  const [description, setDescription] = useState(category.description ?? '')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    setSaving(true)
    setError(null)
    try {
      await updateCategory(category.id, { name, code_letter: codeLetter.trim(), description })
      notify.success('Category updated.')
      onSaved()
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save changes.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !saving && onOpenChange(open)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit category</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <FormField id="edit_category_name" label="Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} disabled={saving} />
          </FormField>
          <FormField id="edit_category_letter" label="Code letter">
            <Input maxLength={3} value={codeLetter} onChange={(e) => setCodeLetter(e.target.value)} disabled={saving} />
          </FormField>
          <FormField id="edit_category_description" label="Description">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} disabled={saving} />
          </FormField>
        </div>

        <DialogFooter>
          <Button variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={saving} onClick={handleSave}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
