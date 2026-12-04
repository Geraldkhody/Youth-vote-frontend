import * as React from 'react'
import { Loader2Icon } from 'lucide-react'
import { AppIcon } from '@/components/app/AppIcon/AppIcon'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'default' | 'destructive'
  /** When set, a reason textarea is shown and required (non-space text) before confirming. */
  reasonLabel?: string
  onConfirm: (reason?: string) => void | Promise<void>
}

// A confirmation dialog for actions that need an explicit yes (approve,
// reject, deactivate, merge...). Pass reasonLabel to also collect a
// required free-text reason. While onConfirm's promise is pending, both
// buttons are disabled and the dialog cannot be dismissed. If onConfirm
// throws, the thrown message is shown verbatim inside the dialog and it
// stays open so the person can retry.
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  reasonLabel,
  onConfirm,
}: ConfirmDialogProps) {
  const [reason, setReason] = React.useState('')
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const triggerRef = React.useRef<HTMLElement | null>(null)

  React.useEffect(() => {
    if (open) {
      triggerRef.current = document.activeElement as HTMLElement
    } else {
      setReason('')
      setError(null)
      setPending(false)
    }
  }, [open])

  const reasonRequired = Boolean(reasonLabel)
  const reasonInvalid = reasonRequired && reason.trim().length === 0

  async function handleConfirm() {
    setPending(true)
    setError(null)
    try {
      await onConfirm(reasonRequired ? reason : undefined)
      setPending(false)
      onOpenChange(false)
      triggerRef.current?.focus()
    } catch (err) {
      setPending(false)
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  function handleOpenChange(next: boolean) {
    if (pending) return
    if (!next) triggerRef.current?.focus()
    onOpenChange(next)
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      {/* Radix's AlertDialog.Content already ignores outside pointer-down
          by design (it's a true alert dialog); only Escape needs guarding. */}
      <AlertDialogContent onEscapeKeyDown={(e) => pending && e.preventDefault()}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>

        {reasonRequired && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="confirm-dialog-reason">{reasonLabel}</Label>
            <Textarea
              id="confirm-dialog-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={pending}
            />
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <AlertDialogFooter>
          <Button variant="outline" disabled={pending} onClick={() => handleOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === 'destructive' ? 'destructive' : 'default'}
            disabled={pending || reasonInvalid}
            onClick={handleConfirm}
          >
            {pending && (
              <AppIcon
                icon={Loader2Icon}
                size="sm"
                aria-hidden={undefined}
                role="status"
                aria-label="Working"
                className="animate-spin motion-reduce:animate-none"
              />
            )}
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
