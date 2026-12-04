// Single place to change event-wide text shown on the public pages.
// The vote fee is never configured here -- it always comes from
// GET /api/voting/status, since only the backend knows the live fee.
export const EVENT_NAME = 'Holy Spirit Youth Awards'
export const EVENT_TAGLINE = 'Celebrating young people who serve, lead and inspire in the parish'

// Empty string hides every "dial <code>" mention, for before the USSD
// short code is assigned.
export const USSD_CODE = '*713*7732#'
export const SUPPORT_PHONE = '0597660303'
export const SUPPORT_EMAIL = ''
