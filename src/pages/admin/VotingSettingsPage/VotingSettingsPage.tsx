import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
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
import { usePageTitle } from '../../../hooks/usePageTitle'
import { notify } from '@/components/app/notify/notify'
import { PageHeader } from '@/components/app/PageHeader/PageHeader'
import { FormField } from '@/components/app/FormField/FormField'
import { ConfirmDialog } from '@/components/app/ConfirmDialog/ConfirmDialog'
import { GmtTime } from '@/components/app/GmtTime/GmtTime'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge, type badgeVariants } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { formatGmt, isoToDatetimeLocal, datetimeLocalToIso } from '../../../utils/formatDateTime'
import type { VariantProps } from 'class-variance-authority'

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>['variant']>

const VOTING_STATE_LABELS: Record<string, { label: string; variant: BadgeVariant }> = {
  not_scheduled: { label: 'Not scheduled', variant: 'secondary' },
  upcoming: { label: 'Upcoming', variant: 'info' },
  open: { label: 'Open', variant: 'success' },
  paused: { label: 'Paused', variant: 'warning' },
  closed: { label: 'Closed', variant: 'secondary' },
}

const NOMINATION_STATE_LABELS: Record<string, { label: string; variant: BadgeVariant }> = {
  open: { label: 'Open', variant: 'success' },
  closing_scheduled: { label: 'Closing soon', variant: 'warning' },
  closed: { label: 'Closed', variant: 'secondary' },
}

function StateBadge({ state, map }: { state: string; map: Record<string, { label: string; variant: BadgeVariant }> }) {
  const entry = map[state]
  return <Badge variant={entry?.variant ?? 'outline'}>{entry?.label ?? state}</Badge>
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

function StatRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{children}</span>
    </div>
  )
}

export function VotingSettingsPage() {
  usePageTitle('Voting settings | Admin')
  const navigate = useNavigate()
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
    await updateNominationSettings({ nominations_closed: true })
    notify.success('Nominations closed.')
    reloadNominationSettings()
  }

  async function handleReopenNominations() {
    await updateNominationSettings({ nominations_closed: false })
    notify.success('Nominations reopened.')
    reloadNominationSettings()
  }

  async function handleSaveNominationClosingTime() {
    setNominationsBusy(true)
    try {
      await updateNominationSettings({ nominations_closes_at: datetimeLocalToIso(nominationClosesLocal) })
      notify.success('Nomination closing time saved.')
      reloadNominationSettings()
    } catch (err) {
      notify.error(err instanceof ApiError ? err.message : 'Failed to save the closing time.')
    } finally {
      setNominationsBusy(false)
    }
  }

  async function handleClearNominationClosingTime() {
    setNominationsBusy(true)
    try {
      await updateNominationSettings({ nominations_closes_at: null })
      setNominationClosesLocal('')
      notify.success('Nomination closing time cleared.')
      reloadNominationSettings()
    } catch (err) {
      notify.error(err instanceof ApiError ? err.message : 'Failed to clear the closing time.')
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
      notify.success(visible ? 'Rankings are now visible to the public.' : 'Rankings are now hidden from the public.')
      reloadRankingSettings()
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
      notify.success(
        showCounts ? 'Vote counts are now shown on the public rankings.' : 'Vote counts are now hidden from the public rankings.',
      )
      reloadRankingSettings()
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
      notify.success(
        showLevels ? 'Standing bars are now shown on the public rankings.' : 'Standing bars are now hidden from the public rankings.',
      )
      reloadRankingSettings()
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
    await updateVotingSettings({
      vote_fee_cedis: feeCedis.trim(),
      voting_opens_at: datetimeLocalToIso(opensLocal),
      voting_closes_at: datetimeLocalToIso(closesLocal),
    })
    notify.success('Voting settings saved.')
    reload()
  }

  async function handlePause() {
    await pauseVoting()
    notify.success('Voting paused.')
    reload()
  }

  async function handleResume() {
    await resumeVoting()
    notify.success('Voting resumed.')
    reload()
  }

  const changeSummary: string[] = []
  if (feeChanged) changeSummary.push(`Fee: GH₵${(settings!.vote_fee_pesewas / 100).toFixed(2)} → GH₵${Number(feeCedis).toFixed(2)}`)
  if (opensChanged) changeSummary.push(`Opens: ${formatGmt(settings!.voting_opens_at)} → ${formatGmt(datetimeLocalToIso(opensLocal))}`)
  if (closesChanged) changeSummary.push(`Closes: ${formatGmt(settings!.voting_closes_at)} → ${formatGmt(datetimeLocalToIso(closesLocal))}`)

  const showFeeWhileOpenWarning = Boolean(status?.is_open) && feeChanged

  const saveDescription =
    (changeSummary.length > 0 ? `This will change: ${changeSummary.join('; ')}` : 'No fields changed.') +
    (showFeeWhileOpenWarning ? ' The new fee applies to new votes only; votes already started keep their fee.' : '')

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Voting settings" description="Control the vote fee, the voting window, and pause/resume voting." />

      {settingsError && (
        <p role="alert" className="text-sm text-destructive">
          {settingsError}
        </p>
      )}
      {statusError && (
        <p role="alert" className="text-sm text-destructive">
          {statusError}
        </p>
      )}

      {!settingsLoading && settings && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Voting</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col divide-y divide-border">
              <StatRow label="State">
                {statusLoading || !status ? 'Checking…' : <StateBadge state={status.state} map={VOTING_STATE_LABELS} />}
              </StatRow>
              <StatRow label="Fee">GH₵{(settings.vote_fee_pesewas / 100).toFixed(2)}</StatRow>
              <StatRow label="Opens">
                <GmtTime iso={settings.voting_opens_at} />
              </StatRow>
              <StatRow label="Closes">
                <GmtTime iso={settings.voting_closes_at} />
              </StatRow>
              <StatRow label="Last updated">
                <GmtTime iso={settings.updated_at} />
              </StatRow>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Edit voting settings</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                <FormField
                  id="vote_fee_cedis"
                  label="Vote fee (GH₵)"
                  hint="A positive amount, at most 2 decimal places."
                  error={fieldErrors.fee}
                >
                  <Input type="text" inputMode="decimal" value={feeCedis} onChange={(e) => setFeeCedis(e.target.value)} />
                </FormField>

                <FormField id="voting_opens_at" label="Opens at (GMT)" error={fieldErrors.window}>
                  <Input type="datetime-local" value={opensLocal} onChange={(e) => setOpensLocal(e.target.value)} />
                </FormField>

                <FormField id="voting_closes_at" label="Closes at (GMT)">
                  <Input type="datetime-local" value={closesLocal} onChange={(e) => setClosesLocal(e.target.value)} />
                </FormField>

                <Button type="submit" className="self-start">
                  Save changes
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pause / resume</CardTitle>
              <CardDescription>
                {status?.state === 'paused'
                  ? 'Voting is currently paused. Resuming lets voters vote again (subject to the window above).'
                  : 'Pausing stops voting immediately for everyone, regardless of the window above.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button
                variant="destructive"
                onClick={() => setShowPauseDialog(true)}
                disabled={status?.state === 'paused'}
              >
                Pause voting
              </Button>
              <Button
                variant="secondary"
                onClick={() => setShowResumeDialog(true)}
                disabled={status?.state !== 'paused'}
              >
                Resume voting
              </Button>
            </CardContent>
          </Card>
        </>
      )}

      {nominationSettingsError && (
        <p role="alert" className="text-sm text-destructive">
          {nominationSettingsError}
        </p>
      )}

      {!nominationSettingsLoading && nominationSettings && (
        <Card>
          <CardHeader>
            <CardTitle>Nominations</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col divide-y divide-border">
              <StatRow label="State">
                <StateBadge state={nominationSettings.state} map={NOMINATION_STATE_LABELS} />
              </StatRow>
              <StatRow label="Closes">
                <GmtTime iso={nominationSettings.nominations_closes_at} />
              </StatRow>
              <StatRow label="Pending nominations">
                {nominationSettings.pending_nominations_count}{' '}
                <Link to="/admin/nominations" className="font-medium text-primary hover:underline">
                  Review
                </Link>
              </StatRow>
            </div>

            <FormField id="nominations_closes_at" label="Closing time (GMT)" hint="Optional. Leave blank for no scheduled close.">
              <Input
                type="datetime-local"
                value={nominationClosesLocal}
                onChange={(e) => setNominationClosesLocal(e.target.value)}
              />
            </FormField>
            <div className="flex flex-wrap gap-3">
              <Button onClick={handleSaveNominationClosingTime} disabled={nominationsBusy}>
                Save closing time
              </Button>
              <Button
                variant="secondary"
                onClick={handleClearNominationClosingTime}
                disabled={nominationsBusy || !nominationSettings.nominations_closes_at}
              >
                Clear
              </Button>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                variant="destructive"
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
          </CardContent>
        </Card>
      )}

      {rankingSettingsError && (
        <p role="alert" className="text-sm text-destructive">
          {rankingSettingsError}
        </p>
      )}

      {!rankingSettingsLoading && rankingSettings && (
        <Card>
          <CardHeader>
            <CardTitle>Public rankings</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="rankings-visible" className="text-sm font-medium text-foreground">
                Show live rankings to the public
              </label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">{rankingSettings.rankings_visible ? 'On' : 'Off'}</span>
                <Switch
                  id="rankings-visible"
                  checked={rankingSettings.rankings_visible}
                  disabled={rankingsBusy}
                  onCheckedChange={(checked) => (checked ? setShowShowRankingsDialog(true) : setShowHideRankingsDialog(true))}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <label htmlFor="rankings-show-counts" className="text-sm font-medium text-foreground">
                Show vote counts on public rankings
              </label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">{rankingSettings.rankings_show_counts ? 'On' : 'Off'}</span>
                <Switch
                  id="rankings-show-counts"
                  checked={rankingSettings.rankings_show_counts}
                  disabled={rankingsBusy}
                  onCheckedChange={(checked) => (checked ? setShowEnableCountsDialog(true) : setShowDisableCountsDialog(true))}
                />
              </div>
            </div>
            {!rankingSettings.rankings_visible && (
              <p className="text-sm text-muted-foreground">Counts have no effect while rankings are hidden.</p>
            )}

            <div className="flex items-center justify-between gap-4">
              <label htmlFor="rankings-show-levels" className="text-sm font-medium text-foreground">
                Show standing bars (no vote counts)
              </label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">{rankingSettings.rankings_show_levels ? 'On' : 'Off'}</span>
                <Switch
                  id="rankings-show-levels"
                  checked={rankingSettings.rankings_show_levels}
                  disabled={rankingsBusy}
                  onCheckedChange={(checked) => (checked ? setShowEnableLevelsDialog(true) : setShowDisableLevelsDialog(true))}
                />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Nominees see how close they are to the leader, but no vote numbers. Bars move in steps and appear once a
              category leader has enough votes.
            </p>
            {rankingSettings.rankings_show_counts && (
              <p className="text-sm text-muted-foreground">While vote counts are on, exact bars are shown instead.</p>
            )}
            {!rankingSettings.rankings_visible && (
              <p className="text-sm text-muted-foreground">Standing bars have no effect while rankings are hidden.</p>
            )}
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={showSaveDialog}
        onOpenChange={setShowSaveDialog}
        title="Save voting settings"
        description={saveDescription}
        confirmLabel="Save"
        onConfirm={handleConfirmSave}
      />

      <ConfirmDialog
        open={showPauseDialog}
        onOpenChange={setShowPauseDialog}
        title="Pause voting"
        description="Voting will stop immediately for everyone."
        confirmLabel="Pause voting"
        variant="destructive"
        onConfirm={handlePause}
      />

      <ConfirmDialog
        open={showResumeDialog}
        onOpenChange={setShowResumeDialog}
        title="Resume voting"
        description="Voting will become available again for everyone, subject to the voting window."
        confirmLabel="Resume voting"
        onConfirm={handleResume}
      />

      <ConfirmDialog
        open={showCloseNominationsDialog}
        onOpenChange={setShowCloseNominationsDialog}
        title="Close nominations"
        description="Nobody will be able to submit new nominations. Pending nominations can still be reviewed."
        confirmLabel="Close nominations now"
        variant="destructive"
        onConfirm={handleCloseNominationsNow}
      />

      <ConfirmDialog
        open={showReopenNominationsDialog}
        onOpenChange={setShowReopenNominationsDialog}
        title="Reopen nominations"
        description="New nominations will be accepted again."
        confirmLabel="Reopen nominations"
        onConfirm={handleReopenNominations}
      />

      <ConfirmDialog
        open={showHideRankingsDialog}
        onOpenChange={setShowHideRankingsDialog}
        title="Hide live rankings"
        description="The public will no longer see the rankings. Votes are not affected."
        confirmLabel="Hide rankings"
        variant="destructive"
        onConfirm={() => handleSetRankingsVisible(false)}
      />

      <ConfirmDialog
        open={showShowRankingsDialog}
        onOpenChange={setShowShowRankingsDialog}
        title="Show live rankings"
        description="The public will be able to see the live rankings."
        confirmLabel="Show rankings"
        onConfirm={() => handleSetRankingsVisible(true)}
      />

      <ConfirmDialog
        open={showEnableCountsDialog}
        onOpenChange={setShowEnableCountsDialog}
        title="Show vote counts"
        description="The public will see how many votes each nominee has. Counts update every few minutes."
        confirmLabel="Show counts"
        onConfirm={() => handleSetShowCounts(true)}
      />

      <ConfirmDialog
        open={showDisableCountsDialog}
        onOpenChange={setShowDisableCountsDialog}
        title="Hide vote counts"
        description="Counts disappear from the public page within about a minute."
        confirmLabel="Hide counts"
        variant="destructive"
        onConfirm={() => handleSetShowCounts(false)}
      />

      <ConfirmDialog
        open={showEnableLevelsDialog}
        onOpenChange={setShowEnableLevelsDialog}
        title="Show standing bars"
        description="The public will see how close each nominee is to the leader. This reveals relative positions, not vote numbers."
        confirmLabel="Show standing bars"
        onConfirm={() => handleSetShowLevels(true)}
      />

      <ConfirmDialog
        open={showDisableLevelsDialog}
        onOpenChange={setShowDisableLevelsDialog}
        title="Hide standing bars"
        description="Standing bars disappear from the public page within about a minute."
        confirmLabel="Hide standing bars"
        variant="destructive"
        onConfirm={() => handleSetShowLevels(false)}
      />
    </div>
  )
}
