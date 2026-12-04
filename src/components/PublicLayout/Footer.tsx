import { Link } from 'react-router-dom'
import { EVENT_NAME, EVENT_TAGLINE, SUPPORT_EMAIL, SUPPORT_PHONE } from '../../config'

const LINK_COLUMNS = [
  { to: '/categories', label: 'Categories' },
  { to: '/vote', label: 'Vote' },
  { to: '/rankings', label: 'Rankings' },
  { to: '/results', label: 'Results' },
  { to: '/#faq', label: 'FAQ' },
]

// Shared focus-ring classes for a link sitting on the dark brand-deeper
// footer -- the default --ring (green primary) would be invisible there,
// so these use a white-ish ring instead, same idea as the button
// variants' outline-inverted/ghost-inverted focus ring.
const INVERTED_LINK_CLASS =
  'rounded-sm text-sm text-on-deep-muted outline-none hover:text-on-deep focus-visible:ring-3 focus-visible:ring-on-deep/50'

// Four columns on wide screens, stacked on phones. Help links are hidden
// individually when their config value is empty, so an unset phone/email
// never shows a dead link.
export function Footer() {
  return (
    <footer className="bg-brand-deeper">
      <div className="mx-auto grid w-full max-w-275 gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8 lg:py-16">
        <div className="flex flex-col gap-2">
          <p className="text-base font-semibold text-on-deep">{EVENT_NAME}</p>
          <p className="text-sm text-on-deep-muted">{EVENT_TAGLINE}</p>
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-on-deep">Links</h3>
          {LINK_COLUMNS.map((link) => (
            <Link key={link.to} to={link.to} className={INVERTED_LINK_CLASS}>
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-on-deep">Help</h3>
          {SUPPORT_PHONE && (
            <a href={`tel:${SUPPORT_PHONE}`} className={INVERTED_LINK_CLASS}>
              {SUPPORT_PHONE}
            </a>
          )}
          {SUPPORT_EMAIL && (
            <a href={`mailto:${SUPPORT_EMAIL}`} className={INVERTED_LINK_CLASS}>
              {SUPPORT_EMAIL}
            </a>
          )}
          {!SUPPORT_PHONE && !SUPPORT_EMAIL && (
            <p className="text-sm text-on-deep-muted">Ask any committee member at your parish.</p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-on-deep">Legal</h3>
          <p className="text-sm text-on-deep-muted">
            &copy; {new Date().getFullYear()} {EVENT_NAME}
          </p>
        </div>
      </div>
    </footer>
  )
}
