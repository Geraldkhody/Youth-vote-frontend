// Phase 4 performance + security guard, run as part of `npm run verify`.
// Reads the Vite build manifest (vite.config.ts sets build.manifest=true)
// and the built dist/ output to check:
//   (a) no public route's chunk graph reaches an admin-only chunk
//   (b) the dev style guide never ships in a production build
//   (c) reports every chunk's raw + gzip size
//   (d) enforces size budgets (see docs/UI_MIGRATION.md for how these were set)
//   (e) dist/ never contains secret-looking strings or a localhost URL
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const distDir = path.join(root, 'dist')
const manifestPath = path.join(distDir, '.vite', 'manifest.json')

const errors = []

let manifest
try {
  manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
} catch {
  console.error(`Could not read ${path.relative(root, manifestPath)} — run "npm run build" first.`)
  process.exit(1)
}

// --- (a) public routes must never pull in an admin chunk -------------------
// Manifest keys for real route/component entry points are their *source*
// path (e.g. "src/pages/admin/NominationsPage/NominationsPage.tsx");
// synthetic shared-chunk keys (e.g. "_dist-abc123.js") never start with "src/".
const isAdminSourceKey = (key) => key.startsWith('src/pages/admin/') || key.startsWith('src/components/AdminShell/')
const isPublicRouteKey = (key) =>
  key.startsWith('src/pages/') && !key.startsWith('src/pages/admin/') && !key.startsWith('src/pages/dev/')

function collectImports(key, seen = new Set()) {
  if (seen.has(key)) return seen
  seen.add(key)
  const entry = manifest[key]
  if (!entry) return seen
  // Only follow *static* imports. A chunk's "imports" can legitimately
  // include "index.html" (Vite's key for the main entry chunk, which
  // holds shared vendor code) — that's just shared code, not evidence of
  // pulling in admin-specific code, and the main entry's own
  // "dynamicImports" lists every lazy() call in the app (public AND
  // admin, since they're all registered in one App.tsx), so it must not
  // be followed either or every route would "reach" every other route.
  for (const imp of entry.imports ?? []) {
    if (imp === 'index.html') continue
    collectImports(imp, seen)
  }
  return seen
}

for (const key of Object.keys(manifest)) {
  if (!isPublicRouteKey(key)) continue
  const reachable = collectImports(key)
  for (const reachedKey of reachable) {
    if (isAdminSourceKey(reachedKey)) {
      errors.push(`${key} transitively imports admin chunk ${reachedKey} — a public route must never pull in admin code`)
    }
  }
}

// --- (b) the dev style guide must never ship ------------------------------
const styleGuideManifestKey = Object.keys(manifest).find((k) => k.includes('pages/dev/StyleGuidePage'))
if (styleGuideManifestKey) {
  errors.push(`${styleGuideManifestKey} is present in the production manifest — the dev style guide must not ship`)
}

// --- (c) + (d) chunk sizes and budgets -------------------------------------
function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, files)
    else files.push(full)
  }
  return files
}

const assetFiles = walk(path.join(distDir, 'assets'))
const jsFiles = assetFiles.filter((f) => f.endsWith('.js'))
const cssFiles = assetFiles.filter((f) => f.endsWith('.css'))

function sizeReport(file) {
  const raw = readFileSync(file)
  const gzip = gzipSync(raw)
  return { file: path.relative(distDir, file), raw: raw.length, gzip: gzip.length }
}

const jsSizes = jsFiles.map(sizeReport).sort((a, b) => b.raw - a.raw)
const cssSizes = cssFiles.map(sizeReport).sort((a, b) => b.raw - a.raw)

console.log('\nJS chunks (raw / gzip):')
for (const s of jsSizes) {
  console.log(`  ${s.file}: ${s.raw} B / ${s.gzip} B gzip`)
}
console.log('\nCSS (raw / gzip):')
for (const s of cssSizes) {
  console.log(`  ${s.file}: ${s.raw} B / ${s.gzip} B gzip`)
}

// Budgets: measured sizes at the end of Phase 4 plus a 15% margin. Numbers
// are also written into docs/UI_MIGRATION.md so a change to either is a
// deliberate decision, not a silent drift.
const BUDGETS = {
  // Largest shared/entry JS chunk (react/react-dom/router + app shell).
  // Measured 334,420 B at the end of Phase 4 + 15% margin.
  mainChunkRaw: 384500,
  // Any individual lazy-loaded route chunk. Measured largest (VotingSettingsPage)
  // 13,802 B at the end of Phase 4 + 15% margin.
  routeChunkRaw: 15900,
  // Total CSS. Measured 69,748 B at the end of Phase 4 + 15% margin.
  cssTotalRaw: 80200,
}

const largestJs = jsSizes[0]
if (largestJs && largestJs.raw > BUDGETS.mainChunkRaw) {
  errors.push(`${largestJs.file} is ${largestJs.raw} B, over the main-chunk budget of ${BUDGETS.mainChunkRaw} B`)
}

const routeChunkPattern = /^(?:assets\/)?(?:[A-Za-z]+Page)-/
for (const s of jsSizes) {
  if (routeChunkPattern.test(s.file) && s.raw > BUDGETS.routeChunkRaw) {
    errors.push(`${s.file} is ${s.raw} B, over the route-chunk budget of ${BUDGETS.routeChunkRaw} B`)
  }
}

const cssTotalRaw = cssSizes.reduce((sum, s) => sum + s.raw, 0)
if (cssTotalRaw > BUDGETS.cssTotalRaw) {
  errors.push(`Total CSS is ${cssTotalRaw} B, over the CSS budget of ${BUDGETS.cssTotalRaw} B`)
}

// Assets over 50 KB are worth a second look (images/fonts especially).
const bigAssets = assetFiles
  .map((f) => ({ file: path.relative(distDir, f), size: statSync(f).size }))
  .filter((a) => a.size > 50 * 1024)
if (bigAssets.length > 0) {
  console.log('\nAssets over 50 KB:')
  for (const a of bigAssets) console.log(`  ${a.file}: ${a.size} B`)
}

// --- (e) dist/ must never contain secrets or localhost URLs ----------------
const FORBIDDEN_STRINGS = ['HUBTEL', 'API_SECRET', 'DB_PASSWORD', 'youth_vote', '.env', 'SECRET_KEY']
// Matches an actual dev-server URL (host *and* port), not react-router's
// internal `http://localhost` placeholder base (which has no port and is
// never a real address).
const LOCALHOST_RE = /(?:localhost|127\.0\.0\.1):\d+/

const textFiles = assetFiles.filter((f) => /\.(js|css|html|map)$/.test(f))
textFiles.push(path.join(distDir, 'index.html'))

for (const file of new Set(textFiles)) {
  let text
  try {
    text = readFileSync(file, 'utf8')
  } catch {
    continue
  }
  for (const needle of FORBIDDEN_STRINGS) {
    if (text.includes(needle)) {
      errors.push(`${path.relative(distDir, file)} contains the forbidden string "${needle}"`)
    }
  }
  if (LOCALHOST_RE.test(text)) {
    errors.push(`${path.relative(distDir, file)} contains a localhost URL`)
  }
}

// --- report ------------------------------------------------------------
if (errors.length > 0) {
  console.error('\nFAILED: check:bundle found the following issues:\n')
  for (const e of errors) console.error(`  - ${e}`)
  process.exit(1)
}

console.log('\ncheck:bundle: OK.')
process.exit(0)
