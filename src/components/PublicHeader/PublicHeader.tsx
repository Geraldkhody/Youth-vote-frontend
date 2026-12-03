import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { MenuIcon } from 'lucide-react'
import { EVENT_NAME } from '../../config'
import { useNominationStatus } from '../../hooks/useNominationStatus'
import { Button } from '../ui/button'
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '../ui/sheet'
import { cn } from '@/lib/utils'

const NAV_LINKS = [
  { to: '/categories', label: 'Categories' },
  { to: '/vote', label: 'Vote' },
  { to: '/rankings', label: 'Rankings' },
  { to: '/results', label: 'Results' },
  { to: '/faq', label: 'FAQ' },
]

// Sticky header shown on every public page (via PublicLayout). Admin pages
// use AdminLayout instead. The mobile nav is a Sheet sliding in from the
// side; the desktop nav is a plain row of links.
export function PublicHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { status: nominationStatus } = useNominationStatus()
  const nominationsClosed = nominationStatus?.state === 'closed'
  const location = useLocation()

  // Close the mobile menu whenever the route changes (e.g. a nav link was
  // tapped), so it never stays open over the new page.
  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'text-sm font-medium text-muted-foreground transition-colors hover:text-foreground',
      isActive && 'text-foreground',
    )

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur supports-backdrop-filter:bg-background/70">
      <div className="mx-auto flex h-16 w-full max-w-[1100px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="truncate text-lg font-semibold text-foreground">
          {EVENT_NAME}
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} className={navLinkClass}>
              {link.label}
            </NavLink>
          ))}
          <Link to="/admin/login" className="text-sm font-medium text-muted-foreground hover:text-foreground">
            Admin
          </Link>
          {nominationsClosed ? (
            <span className="text-sm font-medium text-muted-foreground">Nominations closed</span>
          ) : (
            <Button asChild>
              <Link to="/nominate">Nominate</Link>
            </Button>
          )}
        </nav>

        <Sheet open={menuOpen} onOpenChange={setMenuOpen} modal={false}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
            >
              <MenuIcon aria-hidden="true" />
            </Button>
          </SheetTrigger>
          <SheetContent id="mobile-menu" side="right" className="w-3/4">
            <SheetHeader>
              <SheetTitle>Menu</SheetTitle>
            </SheetHeader>
            <nav aria-label="Mobile" className="flex flex-col gap-1 px-4">
              {NAV_LINKS.map((link) => (
                <SheetClose asChild key={link.to}>
                  <NavLink to={link.to} className="rounded-md px-2 py-2.5 text-base font-medium text-foreground hover:bg-muted">
                    {link.label}
                  </NavLink>
                </SheetClose>
              ))}
              <SheetClose asChild>
                <Link to="/admin/login" className="rounded-md px-2 py-2.5 text-base font-medium text-muted-foreground hover:bg-muted">
                  Admin
                </Link>
              </SheetClose>
              {nominationsClosed ? (
                <span className="px-2 py-2.5 text-base font-medium text-muted-foreground">Nominations closed</span>
              ) : (
                <SheetClose asChild>
                  <Button asChild className="mt-2">
                    <Link to="/nominate">Nominate</Link>
                  </Button>
                </SheetClose>
              )}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
