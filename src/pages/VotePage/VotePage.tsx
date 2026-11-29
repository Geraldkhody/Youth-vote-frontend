import { useState } from 'react'
import type { FormEvent } from 'react'
import { PublicHeader } from '../../components/PublicHeader/PublicHeader'
import { VotingBanner } from '../../components/VotingBanner/VotingBanner'
import { UssdDialBlock } from '../../components/UssdDialBlock/UssdDialBlock'
import { Card } from '../../components/ui/Card/Card'
import { Button } from '../../components/ui/Button/Button'
import { useVotingStatus } from '../../hooks/useVotingStatus'
import { useNomineeDirectory } from '../../hooks/useNomineeDirectory'
import { USSD_CODE } from '../../config'
import styles from './VotePage.module.css'

export function VotePage() {
  const { status, loading: statusLoading, error: statusError } = useVotingStatus()
  const { lookup, loading: directoryLoading, error: directoryError } = useNomineeDirectory()
  const [code, setCode] = useState('')
  const [searched, setSearched] = useState('')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSearched(code.trim())
  }

  const result = searched ? lookup(searched) : null

  const feeText = status?.vote_fee_display ?? 'the live fee shown on this page'

  const otherSteps = [
    'Choose a category, or enter the nominee’s code directly if you already have it.',
    'Enter how many votes you want to buy.',
    'Confirm the amount shown on your phone.',
    'Approve the Mobile Money prompt on your phone to complete payment.',
  ]

  return (
    <div className={styles.page}>
      <PublicHeader />

      <section className={styles.container}>
        <h1 className={styles.heading}>How to vote</h1>
        <VotingBanner status={status} loading={statusLoading} error={statusError} />

        <Card className={styles.stepsCard}>
          <ol className={styles.stepsList}>
            <li>
              {USSD_CODE ? `Dial ${USSD_CODE} on your phone.` : 'Dial the USSD code for this event on your phone.'}
              <UssdDialBlock />
            </li>
            {otherSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className={styles.note}>
            Each vote costs {feeText}. Hubtel may add a small charge of its own on top of this amount. You can buy
            as many votes as you like for any nominee.
          </p>
        </Card>

        <Card className={styles.lookupCard}>
          <h2 className={styles.lookupHeading}>Look up a nominee code</h2>
          <p className={styles.lookupHint}>
            Already have a nominee&apos;s code? Check who it belongs to before you dial.
          </p>
          <form onSubmit={handleSubmit} className={styles.lookupForm}>
            <div className="field">
              <label htmlFor="nominee_code">Nominee code</label>
              <input
                id="nominee_code"
                type="text"
                placeholder="e.g. F65"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            <Button type="submit" variant="secondary" disabled={directoryLoading}>
              {directoryLoading ? 'Loading nominees…' : 'Check code'}
            </Button>
          </form>

          {directoryError && <p className="error-message">{directoryError}</p>}

          {searched && !directoryLoading && (
            <p className={styles.lookupResult} role="status">
              {result
                ? `${result.nominee.full_name} — ${result.category.name} (code ${result.nominee.code})`
                : 'No nominee found for that code.'}
            </p>
          )}
        </Card>
      </section>
    </div>
  )
}
