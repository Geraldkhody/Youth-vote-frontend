import { useState } from 'react'
import type { ReactNode } from 'react'
import { CopyIcon, CheckIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { AppIcon } from '@/components/app/AppIcon/AppIcon'

type CodePillProps = {
  /** Usually the plain code string; a ReactNode when it needs search-match highlighting. */
  code: ReactNode
  className?: string
  /** Plain-text code to copy when provided -- makes the pill itself a tap-to-copy control. */
  copyText?: string
}

// A nominee code (e.g. "B47") in a bordered monospace pill. With `copyText`,
// tapping the pill copies the code -- lets the code double as the copy
// control on narrow screens, where a separate copy button doesn't fit.
export function CodePill({ code, className, copyText }: CodePillProps) {
  const [copied, setCopied] = useState(false)

  if (!copyText) {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded-full border border-border px-2 py-0.5 font-mono text-sm',
          className
        )}
      >
        {code}
      </span>
    )
  }

  async function handleCopy() {
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(copyText!)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard unavailable -- leave the pill as a plain display with no feedback.
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? 'Copied' : `Copy code ${copyText}`}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 font-mono text-sm',
        className
      )}
    >
      {code}
      {copied ? <AppIcon icon={CheckIcon} size="sm" /> : <AppIcon icon={CopyIcon} size="sm" />}
      <span aria-live="polite" className="sr-only">
        {copied ? 'Copied' : ''}
      </span>
    </button>
  )
}
