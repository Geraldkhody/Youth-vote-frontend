import { Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './components/admin/Toast/Toast'
import { RequireAdmin } from './components/RequireAdmin/RequireAdmin'
import { AdminLayout } from './components/AdminLayout/AdminLayout'
import { HomePage } from './pages/HomePage/HomePage'
import { NominatePage } from './pages/NominatePage/NominatePage'
import { NomineesPage } from './pages/NomineesPage/NomineesPage'
import { VotePage } from './pages/VotePage/VotePage'
import { ResultsPage } from './pages/ResultsPage/ResultsPage'
import { RankingsPage } from './pages/RankingsPage/RankingsPage'
import { LoginPage } from './pages/admin/LoginPage/LoginPage'
import { NominationsPage } from './pages/admin/NominationsPage/NominationsPage'
import { NomineesPage as AdminNomineesPage } from './pages/admin/NomineesPage/NomineesPage'
import { CategoriesPage } from './pages/admin/CategoriesPage/CategoriesPage'
import { AuditLogPage } from './pages/admin/AuditLogPage/AuditLogPage'
import { VotingSettingsPage } from './pages/admin/VotingSettingsPage/VotingSettingsPage'
import { TransactionsPage } from './pages/admin/TransactionsPage/TransactionsPage'
import { TalliesPage } from './pages/admin/TalliesPage/TalliesPage'

function NotFound() {
  return <p className="page-message">Page not found.</p>
}

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/nominate" element={<NominatePage />} />
          <Route path="/nominees" element={<NomineesPage />} />
          <Route path="/vote" element={<VotePage />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/rankings" element={<RankingsPage />} />
          <Route path="/admin/login" element={<LoginPage />} />
          <Route
            path="/admin/nominations"
            element={
              <RequireAdmin>
                <AdminLayout>
                  <NominationsPage />
                </AdminLayout>
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/nominees"
            element={
              <RequireAdmin>
                <AdminLayout>
                  <AdminNomineesPage />
                </AdminLayout>
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <RequireAdmin>
                <AdminLayout>
                  <CategoriesPage />
                </AdminLayout>
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/audit-log"
            element={
              <RequireAdmin>
                <AdminLayout>
                  <AuditLogPage />
                </AdminLayout>
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/voting"
            element={
              <RequireAdmin>
                <AdminLayout>
                  <VotingSettingsPage />
                </AdminLayout>
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/transactions"
            element={
              <RequireAdmin>
                <AdminLayout>
                  <TransactionsPage />
                </AdminLayout>
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/tallies"
            element={
              <RequireAdmin>
                <AdminLayout>
                  <TalliesPage />
                </AdminLayout>
              </RequireAdmin>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </ToastProvider>
    </AuthProvider>
  )
}
