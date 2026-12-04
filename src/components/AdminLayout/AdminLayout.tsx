import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  ClipboardCheck,
  FileClock,
  LayoutGrid,
  Menu,
  Receipt,
  Settings,
  Users,
} from 'lucide-react'
import { useAuthContext } from '../../context/AuthContext'
import { EVENT_NAME } from '../../config'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { AppIcon } from '@/components/app/AppIcon/AppIcon'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/admin/nominations', label: 'Nominations', Icon: ClipboardCheck },
  { to: '/admin/nominees', label: 'Nominees', Icon: Users },
  { to: '/admin/categories', label: 'Categories', Icon: LayoutGrid },
  { to: '/admin/voting', label: 'Voting settings', Icon: Settings },
  { to: '/admin/transactions', label: 'Transactions', Icon: Receipt },
  { to: '/admin/tallies', label: 'Tallies', Icon: BarChart3 },
  { to: '/admin/audit-log', label: 'Audit log', Icon: FileClock },
]

// Nav text/hover sit on the dark brand-deeper sidebar, so they use the
// on-deep tokens instead of foreground/muted-foreground/accent (which
// assume a light surface). The active item's left bar uses --highlight
// (amber), since on-deep (white) would blend into the hover overlay.
function navLinkClass({ isActive }: { isActive: boolean }) {
  return cn(
    'flex items-center gap-2.5 rounded-md border-l-2 border-transparent px-3 py-2 text-sm text-on-deep-muted transition-colors hover:bg-on-deep/10 hover:text-on-deep',
    isActive && 'border-highlight bg-on-deep/10 font-medium text-on-deep',
  )
}

// Shared shell for every admin route: skip link, a fixed sidebar on
// desktop (a Sheet-based drawer on phones), one <main> landmark, and a
// noindex meta tag for as long as any admin page is mounted. On every
// route change it scrolls to top and moves focus to <main>, same as
// PublicLayout does for public routes.
export function AdminLayout({ children }: { children: ReactNode }) {
  const { admin, logout } = useAuthContext()
  const navigate = useNavigate()
  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const mainRef = useRef<HTMLElement>(null)
  const isFirstRender = useRef(true)

  async function handleLogout() {
    await logout()
    navigate('/admin/login')
  }

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    setDrawerOpen(false)
    window.scrollTo(0, 0)
    mainRef.current?.focus()
  }, [location.pathname])

  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => {
      document.head.removeChild(meta)
    }
  }, [])

  const navLinks = (
    <nav aria-label="Admin navigation" className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} className={navLinkClass}>
          <AppIcon icon={Icon} size="sm" className="shrink-0" />
          {label}
        </NavLink>
      ))}
    </nav>
  )

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col bg-brand-deeper lg:flex">
        <div className="border-b border-on-deep/10 px-4 py-4">
          <span className="text-sm font-semibold text-on-deep">{EVENT_NAME}</span>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4">{navLinks}</div>
        <div className="border-t border-on-deep/10 px-4 py-4">
          <p className="truncate text-sm font-medium text-on-deep">{admin?.name}</p>
          <Button variant="outline-inverted" size="sm" className="mt-2 w-full" onClick={handleLogout}>
            Logout
          </Button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 bg-brand-deeper px-4 lg:hidden">
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost-inverted"
              size="icon"
              aria-label="Open menu"
              aria-expanded={drawerOpen}
              aria-controls="admin-drawer"
            >
              <AppIcon icon={Menu} size="sm" />
            </Button>
          </SheetTrigger>
          <SheetContent id="admin-drawer" side="left" className="w-64 bg-brand-deeper p-0">
            <SheetHeader>
              <SheetTitle className="text-on-deep">{EVENT_NAME}</SheetTitle>
            </SheetHeader>
            <div className="flex h-full flex-col px-3 pb-4">
              <nav aria-label="Admin navigation" className="flex flex-col gap-1">
                {NAV_ITEMS.map(({ to, label, Icon }) => (
                  <SheetClose asChild key={to}>
                    <NavLink to={to} className={navLinkClass}>
                      <AppIcon icon={Icon} size="sm" className="shrink-0" />
                      {label}
                    </NavLink>
                  </SheetClose>
                ))}
              </nav>
              <div className="mt-auto border-t border-on-deep/10 pt-4">
                <p className="truncate text-sm font-medium text-on-deep">{admin?.name}</p>
                <Button variant="outline-inverted" size="sm" className="mt-2 w-full" onClick={handleLogout}>
                  Logout
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
        <span className="truncate text-sm font-semibold text-on-deep">{EVENT_NAME}</span>
      </header>

      <main id="admin-main" ref={mainRef} tabIndex={-1} className="outline-none lg:ml-60">
        <div className="mx-auto w-full max-w-300 px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </main>
    </div>
  )
}
