import { formatGmt } from '@/utils/formatDateTime'

type GmtTimeProps = {
  iso: string | null
  className?: string
}

// Displays an ISO timestamp formatted in GMT (never the browser's local
// timezone — see formatGmt). Use anywhere a timestamp from the server is
// shown to a person, so the "GMT" rule lives in exactly one place.
export function GmtTime({ iso, className }: GmtTimeProps) {
  return (
    <time dateTime={iso ?? undefined} title={iso ?? undefined} className={className}>
      {formatGmt(iso)}
    </time>
  )
}
