import type { ReactNode } from 'react'
import { CircleIcon, ClockIcon, PauseIcon, CheckCircle2Icon, BanIcon, type LucideIcon } from 'lucide-react'
import type { VotingStatus } from '../../api/client'
import { Alert, AlertDescription } from '../ui/alert'
import { DialCode } from '../app/DialCode/DialCode'
import { AppIcon } from '../app/AppIcon/AppIcon'
import { formatGmt } from '../../utils/formatDateTime'

type VotingBannerProps = {
  status: VotingStatus | null
  loading: boolean
  error: string | null
  ranking?: boolean
}

type BannerContent = { icon: LucideIcon; message: ReactNode }

// Every voting state gets its own plain-text message -- never just a
// colour -- so the banner is readable without colour vision and never
// reports a state it hasn't actually confirmed (loading/error show a
// neutral line instead of guessing). role="status" (not the Alert
// primitive's default role="alert") since this is a routine, polite
// announcement, not an urgent one.
export function VotingBanner({ status, loading, error, ranking }: VotingBannerProps) {
  const content = bannerContent(status, loading, error, ranking)

  return (
    <Alert role="status">
      <AppIcon icon={content.icon} size="sm" />
      <AlertDescription>{content.message}</AlertDescription>
    </Alert>
  )
}

function bannerContent(status: VotingStatus | null, loading: boolean, error: string | null, ranking: boolean=true): BannerContent {
  if (loading) {
    return { icon: ClockIcon, message: 'Checking voting status…' }
  }

  if (error || !status) {
    return { icon: BanIcon, message: 'Voting status is unavailable right now.' }
  }

  switch (status.state) {
    case 'not_scheduled':
      return { icon: ClockIcon, message: 'Voting dates will be announced soon.' }
    case 'upcoming':
      return { icon: ClockIcon, message: `Voting opens on ${formatGmt(status.voting_opens_at)}.` }
    case 'open':
      return {
        icon: CheckCircle2Icon,
        message: (
          <>
            Voting is open.
            {ranking && <DialCode />}
          </>
        ),
      }
    case 'paused':
      return { icon: PauseIcon, message: 'Voting is temporarily paused. Please check back soon.' }
    case 'closed':
      return { icon: CircleIcon, message: 'Voting has closed.' }
  }
}
