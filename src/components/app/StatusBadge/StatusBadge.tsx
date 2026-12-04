import {
  CheckCircle2Icon,
  XCircleIcon,
  ClockIcon,
  CircleIcon,
  BanIcon,
  CreditCardIcon,
  CircleDollarSignIcon,
  RotateCcwIcon,
  AlertCircleIcon,
  PauseIcon,
  EqualIcon,
  type LucideIcon,
} from 'lucide-react'
import { Badge, type badgeVariants } from '@/components/ui/badge'
import type { VariantProps } from 'class-variance-authority'
import { AppIcon } from '@/components/app/AppIcon/AppIcon'

export type Status =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'active'
  | 'inactive'
  | 'paid'
  | 'unpaid'
  | 'refunded'
  | 'success'
  | 'failed'
  | 'cancelled'
  | 'open'
  | 'closed'
  | 'paused'
  | 'tied'

type Variant = NonNullable<VariantProps<typeof badgeVariants>['variant']>

const STATUS_MAP: Record<Status, { variant: Variant; icon: LucideIcon; label: string }> = {
  pending: { variant: 'secondary', icon: ClockIcon, label: 'Pending' },
  approved: { variant: 'success', icon: CheckCircle2Icon, label: 'Approved' },
  rejected: { variant: 'destructive', icon: XCircleIcon, label: 'Rejected' },
  active: { variant: 'success', icon: CircleIcon, label: 'Active' },
  inactive: { variant: 'secondary', icon: BanIcon, label: 'Inactive' },
  paid: { variant: 'success', icon: CreditCardIcon, label: 'Paid' },
  unpaid: { variant: 'warning', icon: CircleDollarSignIcon, label: 'Unpaid' },
  refunded: { variant: 'info', icon: RotateCcwIcon, label: 'Refunded' },
  success: { variant: 'success', icon: CheckCircle2Icon, label: 'Success' },
  failed: { variant: 'destructive', icon: AlertCircleIcon, label: 'Failed' },
  cancelled: { variant: 'secondary', icon: BanIcon, label: 'Cancelled' },
  open: { variant: 'info', icon: CircleIcon, label: 'Open' },
  closed: { variant: 'secondary', icon: BanIcon, label: 'Closed' },
  paused: { variant: 'warning', icon: PauseIcon, label: 'Paused' },
  tied: { variant: 'outline', icon: EqualIcon, label: 'Tied' },
}

type StatusBadgeProps = {
  status: string
  className?: string
}

// Maps a status string to a badge variant, icon and label, so status is
// never shown by colour alone. An unrecognised status still renders — as a
// neutral badge with its raw text — instead of throwing or disappearing.
export function StatusBadge({ status, className }: StatusBadgeProps) {
  const entry = STATUS_MAP[status as Status]

  if (!entry) {
    return (
      <Badge variant="outline" className={className}>
        {status}
      </Badge>
    )
  }

  return (
    <Badge variant={entry.variant} className={className}>
      <AppIcon icon={entry.icon} size="sm" />
      {entry.label}
    </Badge>
  )
}
