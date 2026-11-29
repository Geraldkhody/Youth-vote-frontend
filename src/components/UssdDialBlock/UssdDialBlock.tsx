import { useState } from 'react'
import { USSD_CODE } from '../../config'
import { ussdTelLink } from '../../utils/ussd'
import styles from './UssdDialBlock.module.css'

// Shown wherever the USSD code is mentioned. Hides itself completely until
// a real code is assigned, so there is nothing to hard-code here.
export function UssdDialBlock() {
  const [copied, setCopied] = useState(false)

  if (!USSD_CODE) {
    return null
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(USSD_CODE)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard can fail (permissions, older browsers); the code is
      // already shown as plain text above, so there's nothing else to do.
    }
  }

  return (
    <div className={styles.block}>
      <span className={styles.code}>{USSD_CODE}</span>
      <div className={styles.actions}>
        <button type="button" className={styles.copyButton} onClick={handleCopy}>
          {copied ? 'Copied' : 'Copy code'}
        </button>
        <a className={styles.dialLink} href={ussdTelLink(USSD_CODE)}>
          Tap to dial
        </a>
      </div>
      <p className={styles.note}>
        Some phones can&apos;t dial codes from a link. If tapping does nothing, dial the code above yourself.
      </p>
    </div>
  )
}
