import { useState } from 'react'
import type { FormEvent } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PageContainer } from '@/components/app/PageContainer/PageContainer'
import { PageBand } from '@/components/app/PageBand/PageBand'
import { FormField } from '@/components/app/FormField/FormField'
import { DialCode } from '@/components/app/DialCode/DialCode'
import { VotingBanner } from '../../components/VotingBanner/VotingBanner'
import { useVotingStatus } from '../../hooks/useVotingStatus'
import { useNomineeDirectory } from '../../hooks/useNomineeDirectory'
import { usePageTitle } from '../../hooks/usePageTitle'
import { USSD_CODE } from '../../config'

const OTHER_STEPS = [
  'Choose a category, or enter the nominee’s code directly if you already have it.',
  'Enter how many votes you want to buy.',
  'Confirm the amount shown on your phone.',
  'Approve the Mobile Money prompt on your phone to complete payment.',
]

export function VotePage() {
  usePageTitle('Vote')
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

  return (
    <>
      <PageBand title="How to vote" containerVariant="narrow" />
      <section className="bg-tint py-12 md:py-20">
        <PageContainer variant="narrow" className="flex flex-col gap-6">
          <VotingBanner status={status} loading={statusLoading} error={statusError} ranking={false} />

          <Card>
            <CardContent className="flex flex-col gap-4 p-6">
              <ol className="list-decimal space-y-3 pl-5 leading-relaxed text-foreground">
                <li>
                  {USSD_CODE ? `Dial ${USSD_CODE} on your phone.` : 'Dial the USSD code for this event on your phone.'}
                  <DialCode />
                </li>
                {OTHER_STEPS.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <p className="text-sm text-muted-foreground">
                Each vote costs {feeText}. Hubtel may add a small charge of its own on top of this amount. You can buy
                as many votes as you like for any nominee.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col gap-4 p-6">
              <h2 className="text-lg font-semibold text-foreground">Look up a nominee code</h2>
              <p className="text-sm text-muted-foreground">
                Already have a nominee&apos;s code? Check who it belongs to before you dial.
              </p>
              <form onSubmit={handleSubmit} className="flex flex-col items-start gap-3">
                <FormField id="nominee_code" label="Nominee code">
                  <Input placeholder="e.g. F65" value={code} onChange={(e) => setCode(e.target.value)} />
                </FormField>
                <Button type="submit" variant="secondary" disabled={directoryLoading}>
                  {directoryLoading ? 'Loading nominees…' : 'Check code'}
                </Button>
              </form>

              {directoryError && <p className="text-sm text-destructive">{directoryError}</p>}

              {searched && !directoryLoading && (
                <p role="status" className="font-semibold text-foreground">
                  {result
                    ? `${result.nominee.full_name} — ${result.category.name} (code ${result.nominee.code})`
                    : 'No nominee found for that code.'}
                </p>
              )}
            </CardContent>
          </Card>
        </PageContainer>
      </section>
    </>
  )
}
