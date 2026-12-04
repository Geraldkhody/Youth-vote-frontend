import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { PageContainer } from '@/components/app/PageContainer/PageContainer'
import { PageBand } from '@/components/app/PageBand/PageBand'
import { FormField } from '@/components/app/FormField/FormField'
import { GmtTime } from '@/components/app/GmtTime/GmtTime'
import { useCategories } from '../../hooks/useCategories'
import { useNominationStatus } from '../../hooks/useNominationStatus'
import { usePageTitle } from '../../hooks/usePageTitle'
import { createNomination, ApiError } from '../../api/client'
import { validateNominationForm, type NominationFormValues, type NominationFormErrors } from '../../utils/validation'

const EMPTY_VALUES: NominationFormValues = {
  category_id: '',
  nominee_name: '',
  nominee_phone: '',
  nominator_name: '',
  nominator_phone: '',
}

const DEFAULT_CLOSED_MESSAGE = 'Nominations are closed. Thank you to everyone who took part.'

const WHAT_HAPPENS_NEXT = [
  'The committee reviews every nomination before it is published.',
  'Approved nominees get a unique code people can vote with.',
  'You do not need to do anything else -- there is no confirmation call or email.',
]

export function NominatePage() {
  usePageTitle('Nominate')
  const { categories, loading: categoriesLoading } = useCategories()
  const { status: nominationStatus, loading: statusLoading } = useNominationStatus()
  const [values, setValues] = useState<NominationFormValues>(EMPTY_VALUES)
  const [errors, setErrors] = useState<NominationFormErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  // Set when the server itself refuses a submit as closed (e.g. the form
  // was open when nominations closed). Takes over from nominationStatus,
  // which hasn't refreshed yet, and carries the server's own wording.
  const [closedMessage, setClosedMessage] = useState<string | null>(null)

  const isClosed = closedMessage !== null || nominationStatus?.state === 'closed'

  function updateField(field: keyof NominationFormValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setServerError(null)
    setSuccess(false)

    const validationErrors = validateNominationForm(values)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setSubmitting(true)
    try {
      await createNomination({
        category_id: Number(values.category_id),
        nominee_name: values.nominee_name.trim(),
        nominee_phone: values.nominee_phone.trim(),
        nominator_name: values.nominator_name.trim(),
        nominator_phone: values.nominator_phone.trim(),
      })
      setValues(EMPTY_VALUES)
      setSuccess(true)
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setClosedMessage(err.message)
      } else {
        setServerError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (statusLoading) {
    return (
      <>
        <PageBand title="Nominate" />
        <section className="bg-tint py-12 md:py-20">
          <PageContainer variant="narrow">
            <p className="text-muted-foreground">Checking nomination status…</p>
          </PageContainer>
        </section>
      </>
    )
  }

  if (isClosed) {
    return (
      <>
        <PageBand title="Nominations are closed" containerVariant="narrow" />
        <section className="bg-tint py-12 md:py-20">
          <PageContainer variant="narrow">
            <Card>
              <CardContent className="flex flex-col gap-3 p-6">
                <p className="text-muted-foreground">{closedMessage ?? DEFAULT_CLOSED_MESSAGE}</p>
                <Link to="/" className="font-medium text-primary hover:underline">
                  Back to home
                </Link>
              </CardContent>
            </Card>
          </PageContainer>
        </section>
      </>
    )
  }

  return (
    <>
      <PageBand title="Nominate someone" description="Fill in the details below. We'll review every nomination before it's published." />
      <section className="bg-tint py-12 md:py-20">
        <PageContainer>
      <div className="grid gap-8 md:grid-cols-[1fr_320px]">
        <Card>
          <CardContent className="flex flex-col gap-4 p-6">
            {nominationStatus?.state === 'closing_scheduled' && nominationStatus.nominations_closes_at && (
              <p className="text-sm text-muted-foreground">
                Nominations close on <GmtTime iso={nominationStatus.nominations_closes_at} />.
              </p>
            )}

            {success && (
              <p role="status" className="rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">
                Thank you. Your nomination has been received and is pending review.
              </p>
            )}
            {serverError && (
              <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {serverError}
              </p>
            )}

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              <FormField id="category_id" label="Category" error={errors.category_id}>
                <NativeSelect
                  value={values.category_id}
                  disabled={categoriesLoading}
                  onChange={(e) => updateField('category_id', e.target.value)}
                >
                  <option value="" disabled>
                    Choose a category
                  </option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>

              <FormField id="nominee_name" label="Nominee name" error={errors.nominee_name}>
                <Input value={values.nominee_name} onChange={(e) => updateField('nominee_name', e.target.value)} />
              </FormField>

              <FormField id="nominee_phone" label="Nominee phone number" error={errors.nominee_phone}>
                <Input
                  type="tel"
                  placeholder="0244123456"
                  value={values.nominee_phone}
                  onChange={(e) => updateField('nominee_phone', e.target.value)}
                />
              </FormField>

              <FormField id="nominator_name" label="Your name" error={errors.nominator_name}>
                <Input value={values.nominator_name} onChange={(e) => updateField('nominator_name', e.target.value)} />
              </FormField>

              <FormField id="nominator_phone" label="Your phone number" error={errors.nominator_phone}>
                <Input
                  type="tel"
                  placeholder="0244123456"
                  value={values.nominator_phone}
                  onChange={(e) => updateField('nominator_phone', e.target.value)}
                />
              </FormField>

              <Button type="submit" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit nomination'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6">
          <h2 className="text-base font-semibold text-foreground">What happens next</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
            {WHAT_HAPPENS_NEXT.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
        </PageContainer>
      </section>
    </>
  )
}
