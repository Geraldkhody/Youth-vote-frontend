import { Link } from 'react-router-dom'
import { EVENT_NAME, EVENT_TAGLINE, SUPPORT_EMAIL, SUPPORT_PHONE } from '../../config'

const LINK_COLUMNS = [
  { to: '/categories', label: 'Categories' },
  { to: '/vote', label: 'Vote' },
  { to: '/rankings', label: 'Rankings' },
  { to: '/results', label: 'Results' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
]

// Four columns on wide screens, stacked on phones. Help links are hidden
// individually when their config value is empty, so an unset phone/email
// never shows a dead link.
export function Footer() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto grid w-full max-w-[1100px] gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8 lg:py-16">
        <div className="flex flex-col gap-2">
          <p className="text-base font-semibold text-foreground">{EVENT_NAME}</p>
          <p className="text-sm text-muted-foreground">{EVENT_TAGLINE}</p>
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-foreground">Links</h3>
          {LINK_COLUMNS.map((link) => (
            <Link key={link.to} to={link.to} className="text-sm text-muted-foreground hover:text-foreground">
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-foreground">Help</h3>
          {SUPPORT_PHONE && (
            <a href={`tel:${SUPPORT_PHONE}`} className="text-sm text-muted-foreground hover:text-foreground">
              {SUPPORT_PHONE}
            </a>
          )}
          {SUPPORT_EMAIL && (
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-sm text-muted-foreground hover:text-foreground">
              {SUPPORT_EMAIL}
            </a>
          )}
          {!SUPPORT_PHONE && !SUPPORT_EMAIL && (
            <p className="text-sm text-muted-foreground">Ask any committee member at your parish.</p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-foreground">Legal</h3>
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} {EVENT_NAME}
          </p>
        </div>
      </div>
    </footer>
  )
}
