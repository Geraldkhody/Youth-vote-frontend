// Reads the Fresh Green theme tokens straight out of src/styles/theme.css
// and checks WCAG contrast for every foreground/background pair, in both
// light and dark. Exits non-zero if any *normal text* pair is below 4.5:1.
// UI-component pairs (border vs background) are checked at 3:1 but only
// reported, not enforced, per docs/UI_MIGRATION.md.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const themePath = path.join(__dirname, '..', 'src', 'styles', 'theme.css')
const css = readFileSync(themePath, 'utf8')

function extractBlock(source, selector) {
  const start = source.indexOf(selector)
  if (start === -1) throw new Error(`Could not find ${selector} in theme.css`)
  const openBrace = source.indexOf('{', start)
  const closeBrace = source.indexOf('}', openBrace)
  return source.slice(openBrace + 1, closeBrace)
}

function parseTokens(block) {
  const tokens = {}
  const re = /--([a-z0-9-]+):\s*([^;]+);/g
  let match
  while ((match = re.exec(block))) {
    tokens[match[1]] = match[2].trim()
  }
  return tokens
}

const lightTokens = parseTokens(extractBlock(css, ':root {'))
const darkTokens = parseTokens(extractBlock(css, '.dark {'))

function hexToRgb(hex) {
  const clean = hex.replace('#', '')
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  }
}

function srgbToLinear(channel) {
  const c = channel / 255
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex)
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b)
}

function contrastRatio(hexA, hexB) {
  const lumA = relativeLuminance(hexA)
  const lumB = relativeLuminance(hexB)
  const lighter = Math.max(lumA, lumB)
  const darker = Math.min(lumA, lumB)
  return (lighter + 0.05) / (darker + 0.05)
}

// [token prefix, label] — each is checked as (sc-<prefix>, sc-<prefix>-foreground)
const TEXT_PAIRS = [
  ['background', 'foreground', 'background / foreground'],
  ['card', 'card-foreground', 'card / card-foreground'],
  ['primary', 'primary-foreground', 'primary / primary-foreground'],
  ['muted', 'muted-foreground', 'muted / muted-foreground'],
  ['highlight', 'highlight-foreground', 'highlight / highlight-foreground'],
  ['success', 'success-foreground', 'success / success-foreground'],
  ['warning', 'warning-foreground', 'warning / warning-foreground'],
  ['info', 'info-foreground', 'info / info-foreground'],
  ['destructive', 'destructive-foreground', 'destructive / destructive-foreground'],
  ['rank-gold', 'rank-gold-foreground', 'rank-gold / rank-gold-foreground'],
  ['rank-silver', 'rank-silver-foreground', 'rank-silver / rank-silver-foreground'],
  ['rank-bronze', 'rank-bronze-foreground', 'rank-bronze / rank-bronze-foreground'],
]

const NORMAL_TEXT_MIN = 4.5
const UI_COMPONENT_MIN = 3

function checkTheme(tokens, themeName) {
  const rows = []
  let allNormalTextPass = true

  for (const [bgKey, fgKey, label] of TEXT_PAIRS) {
    const bg = tokens[`sc-${bgKey}`]
    const fg = tokens[`sc-${fgKey}`]
    const ratio = contrastRatio(bg, fg)
    const pass = ratio >= NORMAL_TEXT_MIN
    if (!pass) allNormalTextPass = false
    rows.push({ theme: themeName, label, ratio, min: NORMAL_TEXT_MIN, pass, kind: 'text' })
  }

  // UI component pair: border against background, 3:1, reported only.
  const borderRatio = contrastRatio(tokens['sc-border'], tokens['sc-background'])
  rows.push({
    theme: themeName,
    label: 'border / background (UI component)',
    ratio: borderRatio,
    min: UI_COMPONENT_MIN,
    pass: borderRatio >= UI_COMPONENT_MIN,
    kind: 'ui',
  })

  return { rows, allNormalTextPass }
}

const light = checkTheme(lightTokens, 'light')
const dark = checkTheme(darkTokens, 'dark')
const allRows = [...light.rows, ...dark.rows]

const colWidths = {
  theme: 6,
  label: Math.max(...allRows.map((r) => r.label.length)),
  ratio: 7,
  min: 6,
  result: 6,
}

function padEnd(value, width) {
  return String(value).padEnd(width)
}

console.log(
  padEnd('Theme', colWidths.theme),
  padEnd('Pair', colWidths.label),
  padEnd('Ratio', colWidths.ratio),
  padEnd('Needs', colWidths.min),
  'Result',
)
console.log('-'.repeat(colWidths.theme + colWidths.label + colWidths.ratio + colWidths.min + 10))

for (const row of allRows) {
  const result = row.pass ? 'PASS' : row.kind === 'ui' ? 'low (reported only)' : 'FAIL'
  console.log(
    padEnd(row.theme, colWidths.theme),
    padEnd(row.label, colWidths.label),
    padEnd(row.ratio.toFixed(2) + ':1', colWidths.ratio),
    padEnd(row.min + ':1', colWidths.min),
    result,
  )
}

const failed = !light.allNormalTextPass || !dark.allNormalTextPass

if (failed) {
  console.error('\nFAILED: one or more normal-text pairs are below 4.5:1.')
  process.exit(1)
}

console.log('\nAll normal-text pairs pass 4.5:1 in both themes.')
process.exit(0)
