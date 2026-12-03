# UI Baseline (pre-Tailwind migration)

Captured 2026-12-03, before any Phase 0 changes. Node v26.13.1, npm 11.20.0.

## Test run (`npm test`)

```
Test Files  1 failed | 25 passed (26)
     Tests  1 failed | 141 passed (142)
```

- Failing test: `src/pages/admin/VotingSettingsPage/VotingSettingsPage.test.tsx > VotingSettingsPage > refuses a fee of 0` — times out after 5000ms with `Not implemented: navigation to another Document` (a jsdom limitation unrelated to styling). **Pre-existing failure, not caused by this migration.** It must still fail (or pass) for the same reason after Phase 0 — if it changes, investigate before touching it further.

## Build (`npm run build`)

```
dist/index.html                   0.44 kB │ gzip:   0.29 kB
dist/assets/index-D-Z2-3Oi.css   50.02 kB │ gzip:   9.56 kB
dist/assets/index-CK34d_TD.js   374.85 kB │ gzip: 110.12 kB
```

Raw byte sizes:
- `index-CK34d_TD.js`: 374,856 bytes
- `index-D-Z2-3Oi.css`: 50,023 bytes

## Routes (`src/App.tsx`)

Public:
- `/` → HomePage
- `/nominate` → NominatePage
- `/nominees` → NomineesPage
- `/vote` → VotePage
- `/results` → ResultsPage
- `/rankings` → RankingsPage

Admin (behind `RequireAdmin` + `AdminLayout`):
- `/admin/login` → LoginPage
- `/admin/nominations` → NominationsPage
- `/admin/nominees` → AdminNomineesPage
- `/admin/categories` → CategoriesPage
- `/admin/audit-log` → AuditLogPage
- `/admin/voting` → VotingSettingsPage
- `/admin/transactions` → TransactionsPage
- `/admin/tallies` → TalliesPage

## Existing CSS files and sizes

| File | Bytes |
|---|---|
| src/index.css | 8226 |
| src/styles/tokens.css | 3989 |
| src/components/admin/ConfirmDialog/ConfirmDialog.module.css | 528 |
| src/components/admin/DataTable/DataTable.module.css | 2257 |
| src/components/admin/EmptyState/EmptyState.module.css | 116 |
| src/components/admin/LoadingSkeleton/LoadingSkeleton.module.css | 447 |
| src/components/admin/PageHeader/PageHeader.module.css | 352 |
| src/components/admin/Toast/Toast.module.css | 1297 |
| src/components/AdminLayout/AdminLayout.module.css | 2964 |
| src/components/illustrations/HeroIllustration/HeroIllustration.module.css | 284 |
| src/components/PublicHeader/PublicHeader.module.css | 2441 |
| src/components/ui/Accordion/Accordion.module.css | 903 |
| src/components/ui/Button/Button.module.css | 1771 |
| src/components/ui/Card/Card.module.css | 551 |
| src/components/ui/FeatureCard/FeatureCard.module.css | 465 |
| src/components/ui/ImageCard/ImageCard.module.css | 1250 |
| src/components/ui/Reveal/Reveal.module.css | 288 |
| src/components/ui/SectionHeader/SectionHeader.module.css | 536 |
| src/components/ui/StepCard/StepCard.module.css | 700 |
| src/components/UssdDialBlock/UssdDialBlock.module.css | 1058 |
| src/components/VotingBanner/VotingBanner.module.css | 604 |
| src/pages/admin/AuditLogPage/AuditLogPage.module.css | 267 |
| src/pages/admin/CategoriesPage/CategoriesPage.module.css | 96 |
| src/pages/admin/LoginPage/LoginPage.module.css | 437 |
| src/pages/admin/NominationsPage/NominationsPage.module.css | 281 |
| src/pages/admin/NomineesPage/NomineesPage.module.css | 2215 |
| src/pages/admin/TalliesPage/TalliesPage.module.css | 6593 |
| src/pages/admin/TransactionsPage/TransactionsPage.module.css | 695 |
| src/pages/admin/VotingSettingsPage/VotingSettingsPage.module.css | 1592 |
| src/pages/HomePage/HomePage.module.css | 5213 |
| src/pages/NominatePage/NominatePage.module.css | 430 |
| src/pages/NomineesPage/NomineesPage.module.css | 2698 |
| src/pages/RankingsPage/RankingsPage.module.css | 8483 |
| src/pages/ResultsPage/ResultsPage.module.css | 377 |
| src/pages/VotePage/VotePage.module.css | 970 |

Note: `src/components/ui/*` already exists as a set of hand-built, plain-CSS-module components (Button, Card, Accordion, FeatureCard, ImageCard, Reveal, SectionHeader, StepCard) — these are not shadcn/ui components and are unrelated to the Radix-based shadcn setup this migration introduces. They will need to be reconciled or renamed in a later phase to avoid colliding with shadcn's own `src/components/ui/Button` etc.

## Key dependency versions

- react ^19.3.1, react-dom ^19.3.1, react-router-dom ^7.18.5
- typescript ~7.0.2
- vite ^8.3.5, vitest ^5.0.5
