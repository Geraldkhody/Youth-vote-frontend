import type { VotingStatus } from '../../api/client'
import { USSD_CODE } from '../../config'
import { formatGmt } from '../../utils/formatDateTime'
import styles from './VotingBanner.module.css'

type VotingBannerProps = {
  status: VotingStatus | null
  loading: boolean
  error: string | null
}

// Every voting state gets its own plain-text message -- never just a
// colour -- so the banner is readable without colour vision and never
// reports a state it hasn't actually confirmed (loading/error show a
// neutral line instead of guessing).
export function VotingBanner({ status, loading, error }: VotingBannerProps) {
  if (loading) {
    return (
      <div className={`${styles.banner} ${styles.neutral}`} role="status">
        Checking voting status…
      </div>
    )
  }

  if (error || !status) {
    return (
      <div className={`${styles.banner} ${styles.neutral}`} role="status">
        Voting status is unavailable right now.
      </div>
    )
  }

  const dialLine = USSD_CODE ? ` Dial ${USSD_CODE} to vote.` : ''

  switch (status.state) {
    case 'not_scheduled':
      return (
        <div className={`${styles.banner} ${styles.neutral}`} role="status">
          Voting dates will be announced soon.
        </div>
      )
    case 'upcoming':
      return (
        <div className={`${styles.banner} ${styles.upcoming}`} role="status">
          Voting opens on {formatGmt(status.voting_opens_at)}.
        </div>
      )
    case 'open':
      return (
        <div className={`${styles.banner} ${styles.open}`} role="status">
          Voting is open. Closes {formatGmt(status.voting_closes_at)}.{dialLine}
        </div>
      )
    case 'paused':
      return (
        <div className={`${styles.banner} ${styles.paused}`} role="status">
          Voting is temporarily paused. Please check back soon.
        </div>
      )
    case 'closed':
      return (
        <div className={`${styles.banner} ${styles.closed}`} role="status">
          Voting has closed. Thank you for taking part.
        </div>
      )
  }
}
