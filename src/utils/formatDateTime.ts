// The backend stores every date as UTC, which is also Ghana's own timezone
// (GMT, no daylight saving). We always format with timeZone: 'UTC' so the
// displayed time never shifts with the viewer's browser timezone, and we
// label it "GMT" explicitly rather than relying on people to know that.
const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatGmt(isoString: string | null): string {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return `${formatter.format(date)} GMT`
}

// For a <input type="datetime-local"> value, e.g. "2026-11-30T23:59".
// Values are kept as plain UTC text throughout -- never run through the
// browser's local timezone -- so this is simple string slicing, not a
// Date conversion.
export function isoToDatetimeLocal(isoString: string | null): string {
  if (!isoString) return ''
  return isoString.replace('Z', '').slice(0, 16)
}

// The inverse: what the admin typed in a datetime-local input (always
// "YYYY-MM-DDTHH:mm") becomes "YYYY-MM-DDTHH:mm:ss" for the API, still with
// no timezone conversion -- the typed value is assumed to already be GMT.
export function datetimeLocalToIso(value: string): string | null {
  if (!value) return null
  return value.length === 16 ? `${value}:00` : value
}
