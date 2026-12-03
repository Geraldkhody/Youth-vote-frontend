// Phase 4, Step 6 (optional): builds the app, serves the production build,
// and screenshots every public and admin route at phone/tablet/desktop
// widths in light and dark. Fails if any page overflows horizontally at
// 360px. Every /api/* call is intercepted with a fixture below -- no
// backend is needed, and admin pages are visited as a fake logged-in admin
// (the app stores its admin auth as a bearer token in localStorage, not a
// cookie -- see src/api/client.ts).
import { chromium } from 'playwright'
import { spawn, execSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const outDir = path.join(root, 'docs', 'screenshots', 'final')
mkdirSync(outDir, { recursive: true })

const PORT = 4173
// Vite preview binds the IPv6 loopback (::1) by default on this platform,
// not 127.0.0.1 -- "localhost" resolves correctly either way.
const BASE_URL = `http://localhost:${PORT}`

// --- Fixtures --------------------------------------------------------------
const category = { id: 1, name: 'Most Supportive', code_letter: 'A', description: 'For the biggest cheerleader', is_active: true, created_at: '2026-01-01T00:00:00Z' }
const nomineeSummary = { id: 1, code: 'A47', full_name: 'Ama Owusu', category_id: 1 }
const nominee = { ...nomineeSummary, phone: '233244000000', is_active: true, deactivation_reason: null, created_at: '2026-01-01T00:00:00Z' }
const admin = { name: 'Test Admin', email: 'admin@example.com' }
const votingStatus = {
  state: 'open', is_open: true, vote_fee_pesewas: 100, vote_fee_display: 'GH₵1.00',
  voting_opens_at: '2026-11-25T00:00:00Z', voting_closes_at: '2026-11-30T23:59:00Z',
}
const nominationStatus = { state: 'open', is_open: true, nominations_closes_at: null }
const nomination = {
  id: 1, category_id: 1, nominator_name: 'Kwame Asante', nominator_phone: '233244000001',
  nominee_name: 'Ama Owusu', nominee_phone: '233244000000', nominee_id: null,
  status: 'pending', rejection_reason: null, reviewed_at: null, created_at: '2026-11-20T00:00:00Z',
}
const auditLogEntry = {
  id: 1, admin_id: 1, action: 'nomination.approved', entity_type: 'nomination', entity_id: 1,
  details: { category: 'Most Supportive' }, created_at: '2026-11-20T00:00:00Z',
}
const transaction = {
  reference: 'TX-1', nominee_code: 'A47', nominee_name: 'Ama Owusu', quantity: 1, amount_cedis: '1.00',
  status: 'success', needs_review: false, review_reason: null, last_status_outcome: null, last_status_note: null,
  callback_sent_at: '2026-11-20T00:00:00Z', callback_attempts: 1, created_at: '2026-11-20T00:00:00Z',
  phone: '233244000000', minutes_since_fulfilment: 5,
}
const rankings = {
  visible: true, generated_at: '2026-11-25T00:00:00Z', show_counts: true, show_levels: false,
  categories: [{ id: 1, name: 'Most Supportive', nominees: [{ rank: 1, code: 'A47', full_name: 'Ama Owusu', votes: 12 }] }],
}
const tallies = {
  categories: [{
    id: 1, name: 'Most Supportive', is_test: false, is_active: true, total_votes: 12, successful_payments: 12,
    vote_amount_cedis: 'GH₵1.00',
    nominees: [{ rank: 1, code: 'A47', full_name: 'Ama Owusu', is_active: true, votes: 12, successful_payments: 12 }],
  }],
  totals: { total_votes: 12, successful_payments: 12, vote_amount_cedis: 'GH₵12.00', unconfirmed: { count: 0, amount_cedis: 'GH₵0.00' } },
  integrity: { success_transactions_without_vote: 0, votes_without_success_transaction: 0, amount_mismatch_count: 0, integrity_ok: true },
}
const nominationSettings = { nominations_closed: false, nominations_closes_at: null, state: 'open', pending_nominations_count: 1 }
const votingSettings = { id: 1, vote_fee_pesewas: 100, voting_opens_at: null, voting_closes_at: null, voting_paused: false, updated_at: null, updated_by: null }
const rankingSettings = { rankings_visible: true, rankings_show_counts: true, rankings_show_levels: false }

// Path (regex) -> JSON body, checked in order; first match wins.
const FIXTURES = [
  [/\/api\/auth\/me$/, admin],
  [/\/api\/categories$/, [category]],
  [/\/api\/admin\/categories$/, [category]],
  [/\/api\/nominees\?/, [nomineeSummary]],
  [/\/api\/voting\/status$/, votingStatus],
  [/\/api\/nominations\/status$/, nominationStatus],
  [/\/api\/admin\/nomination-settings$/, nominationSettings],
  [/\/api\/admin\/voting-settings$/, votingSettings],
  [/\/api\/admin\/transactions/, [transaction]],
  [/\/api\/nominations(\?|$)/, [nomination]],
  [/\/api\/nominees\/\d+$/, nominee],
  [/\/api\/rankings$/, rankings],
  [/\/api\/admin\/tallies/, tallies],
  [/\/api\/admin\/ranking-settings$/, rankingSettings],
  [/\/api\/audit-log/, [auditLogEntry]],
]

function fixtureFor(url) {
  for (const [re, body] of FIXTURES) {
    if (re.test(url)) return body
  }
  return []
}

// --- Routes ------------------------------------------------------------
const PUBLIC_ROUTES = ['/', '/nominate', '/categories', '/categories/1', '/vote', '/results', '/rankings', '/faq', '/contact']
const ADMIN_ROUTES = [
  '/admin/login',
  '/admin/nominations',
  '/admin/nominees',
  '/admin/categories',
  '/admin/audit-log',
  '/admin/voting',
  '/admin/transactions',
  '/admin/tallies',
]

const WIDTHS = [360, 768, 1280]
const HEIGHT = 900

function killServer(server) {
  // `shell: true` on Windows spawns cmd.exe wrapping npx wrapping the real
  // vite/node process; server.kill() only kills the cmd.exe shell and
  // leaves the preview server itself (and its port) running. Kill the
  // whole process tree instead.
  if (process.platform === 'win32' && server.pid) {
    try {
      execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' })
    } catch {
      // Already exited -- fine.
    }
  } else {
    server.kill()
  }
}

function slug(route) {
  return route === '/' ? 'home' : route.replace(/^\//, '').replace(/\//g, '-')
}

async function main() {
  console.log('Starting production preview server...')
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
    cwd: root,
    stdio: 'pipe',
    shell: true,
  })
  server.on('exit', (code, sig) => console.error(`\n[preview server exited] code=${code} signal=${sig}`))

  let ready = false
  const deadline = Date.now() + 30000
  while (Date.now() < deadline) {
    try {
      const res = await fetch(BASE_URL)
      if (res.ok || res.status === 404) {
        ready = true
        break
      }
    } catch {
      // Not listening yet.
    }
    await new Promise((r) => setTimeout(r, 500))
  }

  if (!ready) {
    console.error('Preview server did not start in time.')
    killServer(server)
    process.exit(1)
  }

  const browser = await chromium.launch()
  const failures = []

  try {
    for (const scheme of ['light', 'dark']) {
      for (const width of WIDTHS) {
        const context = await browser.newContext({
          viewport: { width, height: HEIGHT },
          colorScheme: scheme,
        })
        await context.route('**/api/**', (route) => {
          route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fixtureFor(route.request().url())) })
        })
        await context.addInitScript(() => {
          window.localStorage.setItem('admin_token', 'fake-screenshot-token')
        })

        const page = await context.newPage()

        for (const route of [...PUBLIC_ROUTES, ...ADMIN_ROUTES]) {
          const isAdmin = route.startsWith('/admin') && route !== '/admin/login'
          try {
            await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle', timeout: 15000 })
            await page.waitForTimeout(300)

            if (width === 360) {
              const overflow = await page.evaluate(
                () => document.documentElement.scrollWidth > window.innerWidth,
              )
              if (overflow) {
                failures.push(`${route} (${scheme}, 360px): horizontal overflow`)
              }
            }

            const file = path.join(outDir, `${slug(route)}-${width}-${scheme}.png`)
            await page.screenshot({ path: file, fullPage: true })
          } catch (err) {
            failures.push(`${route} (${scheme}, ${width}px): ${err.message}`)
          }
          void isAdmin
        }

        await context.close()
      }
    }
  } finally {
    await browser.close()
    killServer(server)
  }

  if (failures.length > 0) {
    console.error('\nFAILED: screenshots.mjs found the following issues:\n')
    for (const f of failures) console.error(`  - ${f}`)
    process.exit(1)
  }

  console.log(`\nscreenshots.mjs: OK. Wrote screenshots to ${path.relative(root, outDir)}`)
  process.exit(0)
}

main()
