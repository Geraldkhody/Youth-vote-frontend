import { lazy, Suspense } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './components/admin/Toast/Toast'
import { RequireAdmin } from './components/RequireAdmin/RequireAdmin'
import { AdminLayout } from './components/AdminLayout/AdminLayout'
import { PublicLayout } from './components/PublicLayout/PublicLayout'
import { HomePage } from './pages/HomePage/HomePage'
import { LoginPage } from './pages/admin/LoginPage/LoginPage'
import { NominationsPage } from './pages/admin/NominationsPage/NominationsPage'
import { NomineesPage as AdminNomineesPage } from './pages/admin/NomineesPage/NomineesPage'
import { CategoriesPage as AdminCategoriesPage } from './pages/admin/CategoriesPage/CategoriesPage'
import { AuditLogPage } from './pages/admin/AuditLogPage/AuditLogPage'
import { VotingSettingsPage } from './pages/admin/VotingSettingsPage/VotingSettingsPage'
import { TransactionsPage } from './pages/admin/TransactionsPage/TransactionsPage'
import { TalliesPage } from './pages/admin/TalliesPage/TalliesPage'

// Every public route past the home page is its own chunk, so the home
// page's bundle stays light and the less-visited pages (rankings
// especially) don't cost anything until someone actually visits them.
const NominatePage = lazy(() => import('./pages/NominatePage/NominatePage').then((m) => ({ default: m.NominatePage })))
const CategoriesPage = lazy(() => import('./pages/CategoriesPage/CategoriesPage').then((m) => ({ default: m.CategoriesPage })))
const CategoryPage = lazy(() => import('./pages/CategoryPage/CategoryPage').then((m) => ({ default: m.CategoryPage })))
const VotePage = lazy(() => import('./pages/VotePage/VotePage').then((m) => ({ default: m.VotePage })))
const ResultsPage = lazy(() => import('./pages/ResultsPage/ResultsPage').then((m) => ({ default: m.ResultsPage })))
const RankingsPage = lazy(() => import('./pages/RankingsPage/RankingsPage').then((m) => ({ default: m.RankingsPage })))
const FaqPage = lazy(() => import('./pages/FaqPage/FaqPage').then((m) => ({ default: m.FaqPage })))
const ContactPage = lazy(() => import('./pages/ContactPage/ContactPage').then((m) => ({ default: m.ContactPage })))

// Dev-only route: never imported (let alone bundled) in a production build,
// since the import itself is behind import.meta.env.DEV.
const StyleGuidePage = import.meta.env.DEV
  ? lazy(() =>
      import('./pages/dev/StyleGuidePage/StyleGuidePage').then((module) => ({
        default: module.StyleGuidePage,
      })),
    )
  : null

function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col items-center gap-4 px-4 py-20 text-center sm:px-6 lg:px-8">
      <h1 className="text-3xl font-semibold text-foreground">Page not found</h1>
      <p className="text-muted-foreground">We couldn&apos;t find the page you&apos;re looking for.</p>
      <Link to="/" className="font-medium text-primary hover:underline">
        Back to home
      </Link>
    </div>
  )
}

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route
              path="/nominate"
              element={
                <Suspense fallback={null}>
                  <NominatePage />
                </Suspense>
              }
            />
            <Route
              path="/categories"
              element={
                <Suspense fallback={null}>
                  <CategoriesPage />
                </Suspense>
              }
            />
            <Route
              path="/categories/:id"
              element={
                <Suspense fallback={null}>
                  <CategoryPage />
                </Suspense>
              }
            />
            <Route
              path="/vote"
              element={
                <Suspense fallback={null}>
                  <VotePage />
                </Suspense>
              }
            />
            <Route
              path="/results"
              element={
                <Suspense fallback={null}>
                  <ResultsPage />
                </Suspense>
              }
            />
            <Route
              path="/rankings"
              element={
                <Suspense fallback={null}>
                  <RankingsPage />
                </Suspense>
              }
            />
            <Route
              path="/faq"
              element={
                <Suspense fallback={null}>
                  <FaqPage />
                </Suspense>
              }
            />
            <Route
              path="/contact"
              element={
                <Suspense fallback={null}>
                  <ContactPage />
                </Suspense>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Route>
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
                  <AdminCategoriesPage />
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
          {import.meta.env.DEV && StyleGuidePage && (
            <Route
              path="/dev/style-guide"
              element={
                <Suspense fallback={null}>
                  <StyleGuidePage />
                </Suspense>
              }
            />
          )}
        </Routes>
      </ToastProvider>
    </AuthProvider>
  )
}
