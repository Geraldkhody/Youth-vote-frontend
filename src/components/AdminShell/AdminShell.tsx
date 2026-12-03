import type { ReactNode } from 'react'
import { RequireAdmin } from '../RequireAdmin/RequireAdmin'
import { AdminLayout } from '../AdminLayout/AdminLayout'

// Bundles the admin guard and chrome into one module, so React.lazy-ing
// this single component keeps RequireAdmin/AdminLayout (and everything
// they pull in) out of the public bundle entirely.
export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <RequireAdmin>
      <AdminLayout>{children}</AdminLayout>
    </RequireAdmin>
  )
}
