import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getVotingSettings,
  updateVotingSettings,
  pauseVoting,
  resumeVoting,
  ApiError,
  type VotingSettings,
} from '../../../api/client'
import { useVotingStatus } from '../../../hooks/useVotingStatus'
import { PageHeader } from '../../../components/admin/PageHeader/PageHeader'
import { InlineError } from '../../../components/admin/InlineError/InlineError'
import { FormField } from '../../../components/admin/FormField/FormField'
import { ConfirmDialog } from '../../../components/admin/ConfirmDialog/ConfirmDialog'
import { useToast } from '../../../components/admin/Toast/Toast'
import { Button } from '../../../components/ui/Button/Button'
import { formatGmt, isoToDatetimeLocal, datetimeLocalToIso } from '../../../utils/formatDateTime'
import styles from './VotingSettingsPage.module.css'

const VOTING_STATE_LABELS: Record<string, string> = {
  not_scheduled: 'Not scheduled',
  upcoming: 'Upcoming',
  open: 'Open',
  paused: 'Paused',
  closed: 'Closed',
}

function VotingStateBadge({ state }: { state: string }) {
  return <span className={`status-badge status-badge--${state}`}>{VOTING_STATE_LABELS[state] ?? state}</span>
}

function validateFee(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return 'Fee is required.'
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return 'Enter a positive amount with at most 2 decimal places.'
  if (Number(trimmed) <= 0) return 'Fee must be greater than 0.'
  return null
}

function validateWindow(opensLocal: string, closesLocal: string): string | null {
  if (opensLocal && closesLocal && closesLocal <= opensLocal) {
    return 'Closing time must be after the opening time.'
  }
  return null
}

export function VotingSettingsPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const { status, loading: statusLoading, error: statusError } = useVotingStatus()

  const [settings, setSettings] = useState<VotingSettings | null>(null)
  const [settingsLoading, setSettingsLoading] = useState(true)
  const [settingsError, setSettingsError] = useState<string | null>(null)

  const [feeCedis, setFeeCedis] = useState('')
  const [opensLocal, setOpensLocal] = useState('')
  const [closesLocal, setClosesLocal] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{ fee?: string; window?: string }>({})

  const [showSaveDialog, setShowSaveDialog] = useState(false)
  const [showPauseDialog, setShowPauseDialog] = useState(false)
  const [showResumeDialog, setShowResumeDialog] = useState(false)
  const [busy, setBusy] = useState(false)

  function reload() {
    setSettingsLoading(true)
    setSettingsError(null)
    getVotingSettings()
      .then((data) => {
        setSettings(data)
        setFeeCedis((data.vote_fee_pesewas / 100).toFixed(2))
        setOpensLocal(isoToDatetimeLocal(data.voting_opens_at))
        setClosesLocal(isoToDatetimeLocal(data.voting_closes_at))
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          navigate('/admin/login', { replace: true })
          return
        }
        setSettingsError(err instanceof ApiError ? err.message : 'Failed to load voting settings.')
      })
      .finally(() => setSettingsLoading(false))
  }

  useEffect(reload, [])

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const feeError = validateFee(feeCedis)
    const windowError = validateWindow(opensLocal, closesLocal)
    setFieldErrors({ fee: feeError ?? undefined, window: windowError ?? undefined })
    if (feeError || windowError) return
    setShowSaveDialog(true)
  }

  const feeChanged = settings ? Number(feeCedis).toFixed(2) !== (settings.vote_fee_pesewas / 100).toFixed(2) : false
  const opensChanged = settings ? opensLocal !== isoToDatetimeLocal(settings.voting_opens_at) : false
  const closesChanged = settings ? closesLocal !== isoToDatetimeLocal(settings.voting_closes_at) : false

  async function handleConfirmSave() {
    setBusy(true)
    try {
      await updateVotingSettings({
        vote_fee_cedis: feeCedis.trim(),
        voting_opens_at: datetimeLocalToIso(opensLocal),
        voting_closes_at: datetimeLocalToIso(closesLocal),
      })
      setShowSaveDialog(false)
      showToast('Voting settings saved.')
      reload()
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to save voting settings.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handlePause() {
    setBusy(true)
    try {
      await pauseVoting()
      setShowPauseDialog(false)
      showToast('Voting paused.')
      reload()
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to pause voting.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleResume() {
    setBusy(true)
    try {
      await resumeVoting()
      setShowResumeDialog(false)
      showToast('Voting resumed.')
      reload()
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to resume voting.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const changeSummary: string[] = []
  if (feeChanged) changeSummary.push(`Fee: GH₵${(settings!.vote_fee_pesewas / 100).toFixed(2)} → GH₵${Number(feeCedis).toFixed(2)}`)
  if (opensChanged) changeSummary.push(`Opens: ${formatGmt(settings!.voting_opens_at)} → ${formatGmt(datetimeLocalToIso(opensLocal))}`)
  if (closesChanged) changeSummary.push(`Closes: ${formatGmt(settings!.voting_closes_at)} → ${formatGmt(datetimeLocalToIso(closesLocal))}`)

  const showFeeWhileOpenWarning = Boolean(status?.is_open) && feeChanged

  return (
    <div>
      <PageHeader title="Voting settings" description="Control the vote fee, the voting window, and pause/resume voting." />

      {settingsError && <InlineError message={settingsError} />}
      {statusError && <InlineError message={statusError} />}

      {!settingsLoading && settings && (
        <>
          <div className="card">
            <div className={styles.statusCard}>
              <div className={styles.statusItem}>
                <span className={styles.statusLabel}>State</span>
                <span className={styles.statusValue}>
                  {statusLoading || !status ? 'Checking…' : <VotingStateBadge state={status.state} />}
                </span>
              </div>
              <div className={styles.statusItem}>
                <span className={styles.statusLabel}>Fee</span>
                <span className={styles.statusValue}>GH₵{(settings.vote_fee_pesewas / 100).toFixed(2)}</span>
              </div>
              <div className={styles.statusItem}>
                <span className={styles.statusLabel}>Opens</span>
                <span className={styles.statusValue}>{formatGmt(settings.voting_opens_at)}</span>
              </div>
              <div className={styles.statusItem}>
                <span className={styles.statusLabel}>Closes</span>
                <span className={styles.statusValue}>{formatGmt(settings.voting_closes_at)}</span>
              </div>
              <div className={styles.statusItem}>
                <span className={styles.statusLabel}>Last updated</span>
                <span className={styles.statusValue}>{formatGmt(settings.updated_at)}</span>
              </div>
            </div>
          </div>

          <div className={`card ${styles.formCard}`}>
            <h2>Edit settings</h2>
            <form onSubmit={handleSubmit} noValidate>
              <FormField id="vote_fee_cedis" label="Vote fee (GH₵)" hint="A positive amount, at most 2 decimal places." error={fieldErrors.fee}>
                <input
                  type="text"
                  inputMode="decimal"
                  value={feeCedis}
                  onChange={(e) => setFeeCedis(e.target.value)}
                />
              </FormField>

              <FormField id="voting_opens_at" label="Opens at (GMT)" error={fieldErrors.window}>
                <input
                  type="datetime-local"
                  value={opensLocal}
                  onChange={(e) => setOpensLocal(e.target.value)}
                />
              </FormField>

              <FormField id="voting_closes_at" label="Closes at (GMT)">
                <input
                  type="datetime-local"
                  value={closesLocal}
                  onChange={(e) => setClosesLocal(e.target.value)}
                />
              </FormField>

              <Button type="submit" disabled={busy}>
                Save changes
              </Button>
            </form>
          </div>

          <div className={`card ${styles.pauseCard}`}>
            <h2>Pause / resume</h2>
            <p>
              {status?.state === 'paused'
                ? 'Voting is currently paused. Resuming lets voters vote again (subject to the window above).'
                : 'Pausing stops voting immediately for everyone, regardless of the window above.'}
            </p>
            <div className={styles.formActions}>
              <Button
                variant="danger"
                onClick={() => setShowPauseDialog(true)}
                disabled={busy || status?.state === 'paused'}
              >
                Pause voting
              </Button>
              <Button
                variant="secondary"
                onClick={() => setShowResumeDialog(true)}
                disabled={busy || status?.state !== 'paused'}
              >
                Resume voting
              </Button>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={showSaveDialog}
        title="Save voting settings"
        message={
          (changeSummary.length > 0 ? `This will change:\n${changeSummary.join('\n')}` : 'No fields changed.') +
          (showFeeWhileOpenWarning
            ? '\n\nThe new fee applies to new votes only; votes already started keep their fee.'
            : '')
        }
        confirmLabel="Save"
        busy={busy}
        onConfirm={handleConfirmSave}
        onCancel={() => setShowSaveDialog(false)}
      />

      <ConfirmDialog
        open={showPauseDialog}
        title="Pause voting"
        message="Voting will stop immediately for everyone."
        confirmLabel="Pause voting"
        danger
        busy={busy}
        onConfirm={handlePause}
        onCancel={() => setShowPauseDialog(false)}
      />

      <ConfirmDialog
        open={showResumeDialog}
        title="Resume voting"
        message="Voting will become available again for everyone, subject to the voting window."
        confirmLabel="Resume voting"
        busy={busy}
        onConfirm={handleResume}
        onCancel={() => setShowResumeDialog(false)}
      />
    </div>
  )
}
