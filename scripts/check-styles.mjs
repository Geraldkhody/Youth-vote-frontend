// Guards the three "no new one-off styling" rules in frontend/CLAUDE.md:
//   - no arbitrary colour values in class names (bg-[#...], text-[rgb(...)])
//   - no inline style objects carrying colour
//   - no new plain CSS file outside the allowed legacy list
// Skips src/components/ui (shadcn-generated primitives, allowed to use
// shadcn's own conventions, e.g. color-mix() in an arbitrary value) and the
// legacy files docs/UI_MIGRATION.md names as shrinking-but-still-allowed.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const srcDir = path.join(root, 'src')

const migrationDoc = readFileSync(path.join(root, 'docs', 'UI_MIGRATION.md'), 'utf8')
const allowedCss = new Set(
  [...migrationDoc.matchAll(/`(src\/[^`]+\.css)`/g)].map((m) => m[1].replace(/\//g, path.sep))
)
// theme.css itself is the one new stylesheet Phase 0 is allowed to add.
allowedCss.add(path.join('src', 'styles', 'theme.css'))

const EXCLUDED_DIRS = new Set([path.join(srcDir, 'components', 'ui')])

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    if (EXCLUDED_DIRS.has(full)) continue
    const stat = statSync(full)
    if (stat.isDirectory()) {
      walk(full, files)
    } else {
      files.push(full)
    }
  }
  return files
}

const allFiles = walk(srcDir)
const codeFiles = allFiles.filter((f) => /\.(tsx?|jsx?)$/.test(f))
const cssFiles = allFiles.filter((f) => f.endsWith('.css'))

const errors = []

// --- 1. Arbitrary colour values in class names ---------------------------
const COLOR_UTILITY_PREFIXES =
  '(?:bg|text|border|ring|fill|stroke|from|via|to|outline|decoration|caret|accent|shadow|divide)'
const arbitraryColorRe = new RegExp(
  `\\b${COLOR_UTILITY_PREFIXES}-\\[(#|rgb\\(|rgba\\(|hsl\\(|hsla\\()`,
  'g'
)

for (const file of codeFiles) {
  const text = readFileSync(file, 'utf8')
  const lines = text.split('\n')
  lines.forEach((line, i) => {
    if (arbitraryColorRe.test(line)) {
      errors.push(`${path.relative(root, file)}:${i + 1}: arbitrary colour value in a class name — use a theme token instead`)
    }
    arbitraryColorRe.lastIndex = 0
  })
}

// --- 2. Inline style objects carrying colour ------------------------------
const COLOR_STYLE_KEY_RE = /\b(color|backgroundColor|borderColor|fill|stroke|outlineColor)\s*:/
for (const file of codeFiles) {
  const text = readFileSync(file, 'utf8')
  const lines = text.split('\n')
  lines.forEach((line, i) => {
    if (/style=\{\{/.test(line) && COLOR_STYLE_KEY_RE.test(line)) {
      errors.push(`${path.relative(root, file)}:${i + 1}: inline style object carries a colour — use a className with a theme token instead`)
    }
  })
}

// --- 3. New .css files outside the allowed list ---------------------------
for (const file of cssFiles) {
  const rel = path.relative(root, file)
  if (!allowedCss.has(rel)) {
    errors.push(`${rel}: new CSS file outside the allowed list in docs/UI_MIGRATION.md`)
  }
}

if (errors.length > 0) {
  console.error('FAILED: check:styles found the following issues:\n')
  for (const e of errors) console.error(`  - ${e}`)
  process.exit(1)
}

console.log(`check:styles: OK (${codeFiles.length} source files, ${cssFiles.length} CSS files checked).`)
process.exit(0)
