import { toast } from 'sonner'

const SUCCESS_DURATION = 5000

// Thin wrapper around sonner so the whole app calls one notify.* API
// instead of `toast` directly. Success toasts are announced politely and
// disappear on their own; error toasts are announced assertively (sonner's
// own toasts use role="status", which is polite, so errors are rendered as
// a custom role="alert" element instead) and stay until dismissed.
export const notify = {
  success(message: string) {
    toast.success(message, { duration: SUCCESS_DURATION })
  },
  error(message: string) {
    toast.custom(
      () => (
        <div
          role="alert"
          className="flex w-full items-start gap-2 rounded-lg border border-destructive/30 bg-popover p-3 text-sm text-popover-foreground shadow-lg"
        >
          {message}
        </div>
      ),
      { duration: Infinity }
    )
  },
}
