import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  getVotingSettings,
  updateVotingSettings,
  pauseVoting,
  resumeVoting,
  getNominationSettings,
  updateNominationSettings,
  getRankingSettings,
  updateRankingSettings,
  ApiError,
  type VotingSettings,
  type NominationSettings,
  type RankingSettings,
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

const NOMINATION_STATE_LABELS: Record<string, string> = {
  open: 'Open',
  closing_scheduled: 'Closing soon',
  closed: 'Closed',
}

function NominationStateBadge({ state }: { state: string }) {
  return <span className={`status-badge status-badge--${state}`}>{NOMINATION_STATE_LABELS[state] ?? state}</span>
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

  const [nominationSettings, setNominationSettings] = useState<NominationSettings | null>(null)
  const [nominationSettingsLoading, setNominationSettingsLoading] = useState(true)
  const [nominationSettingsError, setNominationSettingsError] = useState<string | null>(null)
  const [nominationClosesLocal, setNominationClosesLocal] = useState('')
  const [showCloseNominationsDialog, setShowCloseNominationsDialog] = useState(false)
  const [showReopenNominationsDialog, setShowReopenNominationsDialog] = useState(false)
  const [nominationsBusy, setNominationsBusy] = useState(false)

  function reloadNominationSettings() {
    setNominationSettingsLoading(true)
    setNominationSettingsError(null)
    getNominationSettings()
      .then((data) => {
        setNominationSettings(data)
        setNominationClosesLocal(isoToDatetimeLocal(data.nominations_closes_at))
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          navigate('/admin/login', { replace: true })
          return
        }
        setNominationSettingsError(err instanceof ApiError ? err.message : 'Failed to load nomination settings.')
      })
      .finally(() => setNominationSettingsLoading(false))
  }

  useEffect(reloadNominationSettings, [])

  async function handleCloseNominationsNow() {
    setNominationsBusy(true)
    try {
      await updateNominationSettings({ nominations_closed: true })
      setShowCloseNominationsDialog(false)
      showToast('Nominations closed.')
      reloadNominationSettings()
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to close nominations.', 'error')
    } finally {
      setNominationsBusy(false)
    }
  }

  async function handleReopenNominations() {
    setNominationsBusy(true)
    try {
      await updateNominationSettings({ nominations_closed: false })
      setShowReopenNominationsDialog(false)
      showToast('Nominations reopened.')
      reloadNominationSettings()
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to reopen nominations.', 'error')
    } finally {
      setNominationsBusy(false)
    }
  }

  async function handleSaveNominationClosingTime() {
    setNominationsBusy(true)
    try {
      await updateNominationSettings({ nominations_closes_at: datetimeLocalToIso(nominationClosesLocal) })
      showToast('Nomination closing time saved.')
      reloadNominationSettings()
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to save the closing time.', 'error')
    } finally {
      setNominationsBusy(false)
    }
  }

  async function handleClearNominationClosingTime() {
    setNominationsBusy(true)
    try {
      await updateNominationSettings({ nominations_closes_at: null })
      setNominationClosesLocal('')
      showToast('Nomination closing time cleared.')
      reloadNominationSettings()
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to clear the closing time.', 'error')
    } finally {
      setNominationsBusy(false)
    }
  }

  const [rankingSettings, setRankingSettings] = useState<RankingSettings | null>(null)
  const [rankingSettingsLoading, setRankingSettingsLoading] = useState(true)
  const [rankingSettingsError, setRankingSettingsError] = useState<string | null>(null)
  const [showHideRankingsDialog, setShowHideRankingsDialog] = useState(false)
  const [showShowRankingsDialog, setShowShowRankingsDialog] = useState(false)
  const [rankingsBusy, setRankingsBusy] = useState(false)

  function reloadRankingSettings() {
    setRankingSettingsLoading(true)
    setRankingSettingsError(null)
    getRankingSettings()
      .then(setRankingSettings)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          navigate('/admin/login', { replace: true })
          return
        }
        setRankingSettingsError(err instanceof ApiError ? err.message : 'Failed to load ranking settings.')
      })
      .finally(() => setRankingSettingsLoading(false))
  }

  useEffect(reloadRankingSettings, [])

  async function handleSetRankingsVisible(visible: boolean) {
    setRankingsBusy(true)
    try {
      await updateRankingSettings({ rankings_visible: visible })
      setShowHideRankingsDialog(false)
      setShowShowRankingsDialog(false)
      showToast(visible ? 'Rankings are now visible to the public.' : 'Rankings are now hidden from the public.')
      reloadRankingSettings()
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to update ranking settings.', 'error')
    } finally {
      setRankingsBusy(false)
    }
  }

  const [showEnableCountsDialog, setShowEnableCountsDialog] = useState(false)
  const [showDisableCountsDialog, setShowDisableCountsDialog] = useState(false)

  async function handleSetShowCounts(showCounts: boolean) {
    setRankingsBusy(true)
    try {
      await updateRankingSettings({ rankings_show_counts: showCounts })
      setShowEnableCountsDialog(false)
      setShowDisableCountsDialog(false)
      showToast(showCounts ? 'Vote counts are now shown on the public rankings.' : 'Vote counts are now hidden from the public rankings.')
      reloadRankingSettings()
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to update ranking settings.', 'error')
    } finally {
      setRankingsBusy(false)
    }
  }

  const [showEnableLevelsDialog, setShowEnableLevelsDialog] = useState(false)
  const [showDisableLevelsDialog, setShowDisableLevelsDialog] = useState(false)

  async function handleSetShowLevels(showLevels: boolean) {
    setRankingsBusy(true)
    try {
      await updateRankingSettings({ rankings_show_levels: showLevels })
      setShowEnableLevelsDialog(false)
      setShowDisableLevelsDialog(false)
      showToast(showLevels ? 'Standing bars are now shown on the public rankings.' : 'Standing bars are now hidden from the public rankings.')
      reloadRankingSettings()
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to update ranking settings.', 'error')
    } finally {
      setRankingsBusy(false)
    }
  }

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

      {nominationSettingsError && <InlineError message={nominationSettingsError} />}

      {!nominationSettingsLoading && nominationSettings && (
        <div className={`card ${styles.pauseCard}`}>
          <h2>Nominations</h2>
          <div className={styles.statusCard}>
            <div className={styles.statusItem}>
              <span className={styles.statusLabel}>State</span>
              <span className={styles.statusValue}>
                <NominationStateBadge state={nominationSettings.state} />
              </span>
            </div>
            <div className={styles.statusItem}>
              <span className={styles.statusLabel}>Closes</span>
              <span className={styles.statusValue}>{formatGmt(nominationSettings.nominations_closes_at)}</span>
            </div>
            <div className={styles.statusItem}>
              <span className={styles.statusLabel}>Pending nominations</span>
              <span className={styles.statusValue}>
                {nominationSettings.pending_nominations_count}{' '}
                <Link to="/admin/nominations">Review</Link>
              </span>
            </div>
          </div>

          <FormField id="nominations_closes_at" label="Closing time (GMT)" hint="Optional. Leave blank for no scheduled close.">
            <input
              type="datetime-local"
              value={nominationClosesLocal}
              onChange={(e) => setNominationClosesLocal(e.target.value)}
            />
          </FormField>
          <div className={styles.formActions}>
            <Button onClick={handleSaveNominationClosingTime} disabled={nominationsBusy}>
              Save closing time
            </Button>
            <Button variant="secondary" onClick={handleClearNominationClosingTime} disabled={nominationsBusy || !nominationSettings.nominations_closes_at}>
              Clear
            </Button>
          </div>

          <div className={styles.formActions}>
            <Button
              variant="danger"
              onClick={() => setShowCloseNominationsDialog(true)}
              disabled={nominationsBusy || nominationSettings.nominations_closed}
            >
              Close nominations now
            </Button>
            <Button
              variant="secondary"
              onClick={() => setShowReopenNominationsDialog(true)}
              disabled={nominationsBusy || !nominationSettings.nominations_closed}
            >
              Reopen nominations
            </Button>
          </div>
        </div>
      )}

      {rankingSettingsError && <InlineError message={rankingSettingsError} />}

      {!rankingSettingsLoading && rankingSettings && (
        <div className={`card ${styles.pauseCard}`}>
          <h2>Live rankings</h2>
          <div className={styles.rankingsSwitchRow}>
            <label className={styles.rankingsSwitchLabel}>
              <input
                type="checkbox"
                checked={rankingSettings.rankings_visible}
                disabled={rankingsBusy}
                onChange={(e) =>
                  e.target.checked ? setShowShowRankingsDialog(true) : setShowHideRankingsDialog(true)
                }
              />
              Show live rankings to the public
            </label>
            <span className={styles.rankingsSwitchState}>{rankingSettings.rankings_visible ? 'On' : 'Off'}</span>
          </div>

          <div className={styles.rankingsSwitchRow}>
            <label className={styles.rankingsSwitchLabel}>
              <input
                type="checkbox"
                checked={rankingSettings.rankings_show_counts}
                disabled={rankingsBusy}
                onChange={(e) =>
                  e.target.checked ? setShowEnableCountsDialog(true) : setShowDisableCountsDialog(true)
                }
              />
              Show vote counts on public rankings
            </label>
            <span className={styles.rankingsSwitchState}>{rankingSettings.rankings_show_counts ? 'On' : 'Off'}</span>
          </div>
          {!rankingSettings.rankings_visible && (
            <p className={styles.rankingsHint}>Counts have no effect while rankings are hidden.</p>
          )}

          <div className={styles.rankingsSwitchRow}>
            <label className={styles.rankingsSwitchLabel}>
              <input
                type="checkbox"
                checked={rankingSettings.rankings_show_levels}
                disabled={rankingsBusy}
                onChange={(e) =>
                  e.target.checked ? setShowEnableLevelsDialog(true) : setShowDisableLevelsDialog(true)
                }
              />
              Show standing bars (no vote counts)
            </label>
            <span className={styles.rankingsSwitchState}>{rankingSettings.rankings_show_levels ? 'On' : 'Off'}</span>
          </div>
          <p className={styles.rankingsHelperText}>
            Nominees see how close they are to the leader, but no vote numbers. Bars move in steps and appear once a
            category leader has enough votes.
          </p>
          {rankingSettings.rankings_show_counts && (
            <p className={styles.rankingsHint}>While vote counts are on, exact bars are shown instead.</p>
          )}
          {!rankingSettings.rankings_visible && (
            <p className={styles.rankingsHint}>Standing bars have no effect while rankings are hidden.</p>
          )}
        </div>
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

      <ConfirmDialog
        open={showCloseNominationsDialog}
        title="Close nominations"
        message="Nobody will be able to submit new nominations. Pending nominations can still be reviewed."
        confirmLabel="Close nominations now"
        danger
        busy={nominationsBusy}
        onConfirm={handleCloseNominationsNow}
        onCancel={() => setShowCloseNominationsDialog(false)}
      />

      <ConfirmDialog
        open={showReopenNominationsDialog}
        title="Reopen nominations"
        message="New nominations will be accepted again."
        confirmLabel="Reopen nominations"
        busy={nominationsBusy}
        onConfirm={handleReopenNominations}
        onCancel={() => setShowReopenNominationsDialog(false)}
      />

      <ConfirmDialog
        open={showHideRankingsDialog}
        title="Hide live rankings"
        message="The public will no longer see the rankings. Votes are not affected."
        confirmLabel="Hide rankings"
        danger
        busy={rankingsBusy}
        onConfirm={() => handleSetRankingsVisible(false)}
        onCancel={() => setShowHideRankingsDialog(false)}
      />

      <ConfirmDialog
        open={showShowRankingsDialog}
        title="Show live rankings"
        message="The public will be able to see the live rankings."
        confirmLabel="Show rankings"
        busy={rankingsBusy}
        onConfirm={() => handleSetRankingsVisible(true)}
        onCancel={() => setShowShowRankingsDialog(false)}
      />

      <ConfirmDialog
        open={showEnableCountsDialog}
        title="Show vote counts"
        message="The public will see how many votes each nominee has. Counts update every few minutes."
        confirmLabel="Show counts"
        busy={rankingsBusy}
        onConfirm={() => handleSetShowCounts(true)}
        onCancel={() => setShowEnableCountsDialog(false)}
      />

      <ConfirmDialog
        open={showDisableCountsDialog}
        title="Hide vote counts"
        message="Counts disappear from the public page within about a minute."
        confirmLabel="Hide counts"
        danger
        busy={rankingsBusy}
        onConfirm={() => handleSetShowCounts(false)}
        onCancel={() => setShowDisableCountsDialog(false)}
      />

      <ConfirmDialog
        open={showEnableLevelsDialog}
        title="Show standing bars"
        message="The public will see how close each nominee is to the leader. This reveals relative positions, not vote numbers."
        confirmLabel="Show standing bars"
        busy={rankingsBusy}
        onConfirm={() => handleSetShowLevels(true)}
        onCancel={() => setShowEnableLevelsDialog(false)}
      />

      <ConfirmDialog
        open={showDisableLevelsDialog}
        title="Hide standing bars"
        message="Standing bars disappear from the public page within about a minute."
        confirmLabel="Hide standing bars"
        danger
        busy={rankingsBusy}
        onConfirm={() => handleSetShowLevels(false)}
        onCancel={() => setShowDisableLevelsDialog(false)}
      />
    </div>
  )
}
