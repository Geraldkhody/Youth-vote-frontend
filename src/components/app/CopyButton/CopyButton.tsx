import * as React from 'react'
import { CopyIcon, CheckIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AppIcon } from '@/components/app/AppIcon/AppIcon'

type CopyButtonProps = {
  text: string
  className?: string
}

// Copies `text` to the clipboard. Shows "Copied" for ~2s, or "Copy failed"
// if the clipboard API isn't available/permitted, and announces either
// change politely via a visually hidden aria-live region (separate from
// the visible label, so screen readers hear it even if they missed the
// visible change).
export function CopyButton({ text, className }: CopyButtonProps) {
  const [status, setStatus] = React.useState<'idle' | 'copied' | 'failed'>('idle')

  async function handleCopy() {
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(text)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
    setTimeout(() => setStatus('idle'), 2000)
  }

  const label = status === 'copied' ? 'Copied' : status === 'failed' ? 'Copy failed' : 'Copy'

  return (
    <Button variant="ghost" size="sm" className={className} onClick={handleCopy}>
      {status === 'copied' ? <AppIcon icon={CheckIcon} size="sm" /> : <AppIcon icon={CopyIcon} size="sm" />}
      {label}
      <span aria-live="polite" className="sr-only">
        {status !== 'idle' ? label : ''}
      </span>
    </Button>
  )
}
