import { cn } from '@/lib/utils'

type NomineeAvatarProps = {
  name: string
  className?: string
}

// A deterministic colour, chosen from the theme tokens, so re-renders and
// re-fetches never make the same name's circle flicker between colours.
const COLOR_CLASSES = [
  'bg-primary/15 text-primary',
  'bg-info/15 text-info',
  'bg-success/15 text-success',
  'bg-warning/15 text-warning',
  'bg-destructive/15 text-destructive',
  'bg-highlight/15 text-highlight',
]

function colorForName(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0
  }
  return COLOR_CLASSES[Math.abs(hash) % COLOR_CLASSES.length]
}

function initialsForName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return (parts[0]![0] + parts[parts.length - 1]![0]).toUpperCase()
}

// A placeholder avatar: a nominee's initials in a circle whose colour is
// derived deterministically from their name — no photo, no randomness.
export function NomineeAvatar({ name, className }: NomineeAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
        colorForName(name),
        className
      )}
    >
      {initialsForName(name)}
    </span>
  )
}
