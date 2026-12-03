import type { ReactNode } from 'react'
import { RequireAdmin } from '../RequireAdmin/RequireAdmin'
import { AdminLayout } from '../AdminLayout/AdminLayout'
import { Toaster } from '@/components/ui/sonner'

// Bundles the admin guard, chrome and toast renderer into one module, so
// React.lazy-ing this single component keeps all of it (and everything it
// pulls in, including sonner) out of the public bundle entirely. <Toaster />
// lives here rather than in App.tsx because, so far, only admin pages call
// notify.
export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <RequireAdmin>
      <AdminLayout>{children}</AdminLayout>
      <Toaster />
    </RequireAdmin>
  )
}
