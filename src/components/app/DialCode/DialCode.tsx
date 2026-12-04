import { CopyButton } from '@/components/app/CopyButton/CopyButton'
import { ussdTelLink } from '../../../utils/ussd'
import { USSD_CODE } from '../../../config'

// Shown wherever the USSD code is mentioned. Hides itself completely until
// a real code is assigned (USSD_CODE === ''), so there is nothing to
// hard-code here. The dial link is always built from USSD_CODE, never
// written out by hand, so * and # stay correctly percent-encoded.
export function DialCode() {
  if (!USSD_CODE) {
    return null
  }

  return (
    <div className="flex flex-col items-start gap-2 rounded-lg border border-border bg-card p-4 mt-3">
      <span className="font-mono text-2xl font-semibold tracking-wide text-foreground">{USSD_CODE}</span>
      <div className="flex items-center gap-2">
        <CopyButton text={USSD_CODE} />
        <a href={ussdTelLink(USSD_CODE)} className="text-sm font-medium text-primary hover:underline">
          Tap to dial
        </a>
      </div>
      <p className="text-xs text-muted-foreground">
        Some phones can&apos;t dial codes from a link. If tapping does nothing, dial the code above yourself.
      </p>
    </div>
  )
}
