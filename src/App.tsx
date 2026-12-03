import { lazy, Suspense, type ReactNode } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './components/admin/Toast/Toast'
import { PublicLayout } from './components/PublicLayout/PublicLayout'
import { HomePage } from './pages/HomePage/HomePage'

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

// The whole admin area is its own lazy chunk group: none of this loads on
// a public route, and the public bundle never pulls in admin code.
const LoginPage = lazy(() => import('./pages/admin/LoginPage/LoginPage').then((m) => ({ default: m.LoginPage })))
const NominationsPage = lazy(() =>
  import('./pages/admin/NominationsPage/NominationsPage').then((m) => ({ default: m.NominationsPage })),
)
const AdminNomineesPage = lazy(() =>
  import('./pages/admin/NomineesPage/NomineesPage').then((m) => ({ default: m.NomineesPage })),
)
const AdminCategoriesPage = lazy(() =>
  import('./pages/admin/CategoriesPage/CategoriesPage').then((m) => ({ default: m.CategoriesPage })),
)
const AuditLogPage = lazy(() =>
  import('./pages/admin/AuditLogPage/AuditLogPage').then((m) => ({ default: m.AuditLogPage })),
)
const VotingSettingsPage = lazy(() =>
  import('./pages/admin/VotingSettingsPage/VotingSettingsPage').then((m) => ({ default: m.VotingSettingsPage })),
)
const TransactionsPage = lazy(() =>
  import('./pages/admin/TransactionsPage/TransactionsPage').then((m) => ({ default: m.TransactionsPage })),
)
const TalliesPage = lazy(() =>
  import('./pages/admin/TalliesPage/TalliesPage').then((m) => ({ default: m.TalliesPage })),
)
const AdminShell = lazy(() =>
  import('./components/AdminShell/AdminShell').then((m) => ({ default: m.AdminShell })),
)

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

function AdminNotFound() {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <h1 className="text-2xl font-semibold text-foreground">Page not found</h1>
      <p className="text-sm text-muted-foreground">We couldn&apos;t find that admin page.</p>
      <Link to="/admin/nominations" className="text-sm font-medium text-primary hover:underline">
        Back to nominations
      </Link>
    </div>
  )
}

function AdminRoute({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AdminShell>
        <Suspense fallback={null}>{children}</Suspense>
      </AdminShell>
    </Suspense>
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
          <Route
            path="/admin/login"
            element={
              <Suspense fallback={null}>
                <LoginPage />
              </Suspense>
            }
          />
          <Route
            path="/admin/nominations"
            element={
              <AdminRoute>
                <NominationsPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/nominees"
            element={
              <AdminRoute>
                <AdminNomineesPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <AdminRoute>
                <AdminCategoriesPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/audit-log"
            element={
              <AdminRoute>
                <AuditLogPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/voting"
            element={
              <AdminRoute>
                <VotingSettingsPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/transactions"
            element={
              <AdminRoute>
                <TransactionsPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/tallies"
            element={
              <AdminRoute>
                <TalliesPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/*"
            element={
              <AdminRoute>
                <AdminNotFound />
              </AdminRoute>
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
